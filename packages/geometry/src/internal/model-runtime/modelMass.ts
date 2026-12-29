import type {
  AutoMovieModelMaterial,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModelPhysics,
  IAutoMovieModelSubstance,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply, rotateVector } from "../rotation/quaternion";
import { add, dot, scale, subtract } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { canDeferAggregateInertia } from "./canDeferAggregateInertia";
import { measuredMass } from "./measuredMass";
import type { placeModel } from "./placeModel";
import { shellMatter } from "./shellMatter";
import { thinShells } from "./thinShells";

/**
 * Weigh every part and the whole. A premise that cannot hold is told at its own place,
 * and a part to which the others give no mass stays without one. It is never given a
 * mass that nothing states.
 */
export function modelMass(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[],
  made: (
    material: AutoMovieModelMaterial | undefined,
  ) => IAutoMovieModelSubstance | undefined, issues: ModelIssues,
): {
  masses: IAutoMovieCompiledModel["masses"];
  properties: IAutoMovieCompiledModel.IMassProperties | null;
  moments: IModelRecord["moments"];
} {
  type Path = readonly (string | number)[];
  const physics: IAutoMovieModelPhysics | null = input.physics;
  const empty = { masses: {}, properties: null, moments: {} };
  if (!physics) return empty;
  const tell = (kind: "range" | "reference" | "unsupported", path: Path, reason: string,
    value: string | number | null = null): void => issues.tell(
      "model.mass",
      kind,
      path,
      reason,
      value,
    );
  let least: number = input.correction?.minimum ?? 0;
  if (input.correction && (least <= 0 || !input.correction.source)) {
    tell(
      "range",
      ["correction"],
      "A mass correction requires a positive bound and a source",
      least,
    );
    least = 0;
  }
  const volumes: Map<string, number> = new Map();
  const weights: Map<string, number> = new Map();
  const masses: Map<string, number> = new Map();
  const centers: Map<string, IAutoMovieVector3> = new Map();
  const matters: Map<IModelPiece, ReturnType<typeof shellMatter>> = new Map();
  const shells: Map<IModelPiece, ReturnType<typeof shellMatter>> = new Map();
  /** Ordered non-member pieces grouped by `element.id`, built lazily on first hollow part. */
  let ownByElement: Map<string, IModelPiece[]> | undefined;
  /** Parts that nothing weighs, which is told. */
  const open: Set<string> = new Set();
  for (const piece of pieces) {
    const { hollow } = piece.element;
    if (
      piece.member !== undefined ||
      piece.element.drawn ||
      !(piece.form.volume ||
      hollow === true)
    )
      continue;
    const name: string = piece.element.id;
    if (hollow === true && !shells.has(piece)) {
      if (ownByElement === undefined) {
        ownByElement = new Map();
        for (const candidate of pieces) {
          if (candidate.member !== undefined) continue;
          const id: string = candidate.element.id;
          let group: IModelPiece[] | undefined = ownByElement.get(id);
          if (!group) ownByElement.set(id, (group = []));
          group.push(candidate);
        }
      }
      const own: readonly IModelPiece[] = ownByElement.get(name) ?? [];
      const laid = issues.attempt(
        "model.mass",
        [...layout.partPath(name), "hollow"],
        () =>
          thinShells(
            own.map(({ form }) => form),
            name,
          ),
      );
      for (const [i, each] of own.entries())
        shells.set(each, laid?.[i] ?? each.form);
    }
    // A part whose wall cannot be made is weighed as the solid it encloses.
    const matter: ReturnType<typeof shellMatter> = (hollow === undefined ? piece.form
      : hollow === true ? shells.get(piece)
      : issues.attempt("model.mass", [...layout.partPath(name), "hollow"], () => {
        if (volumes.has(name))
          throw new RangeError(`The hollow part ${name} is no single convex solid`);
        return shellMatter(piece.form, hollow, name);
      })) ?? piece.form;
    matters.set(piece, matter);
    volumes.set(name, (volumes.get(name) ?? 0) + matter.volume);
    const center: IAutoMovieVector3 = preparePoint({
      position: piece.frame.translation, rotation: piece.frame.rotation,
    })(matter.centroid);
    centers.set(piece.part.id, center);
  }
  const untaken: Set<string> = new Set();
  for (const { element, member } of pieces) {
    const { id } = element;
    if (
      member !== undefined ||
      element.drawn ||
      volumes.has(id) ||
      untaken.has(id)
    )
      continue;
    const basis = (["mass", "massPer", "share", "density"] as const).find(
      (name) => element[name] !== undefined,
    );
    if (basis === undefined) continue;
    untaken.add(id);
    const value = element[basis];
    issues.warnings.push({
      ...familyFinding("model.mass", "unsupported", [...layout.partPath(id), basis], typeof value === "number" ? value : null,
        `${id} states its ${basis}, but its shape encloses no volume over which a mass could lie, so it weighs nothing.`,
        "Give the part a shape with a volume, state the mass on the part that carries it, or declare the part as drawn."),
      severity: "warning",
    });
  }
  if (!input.unweighed) weigh(physics);
  for (const [id, volume] of volumes) {
    const least: number | undefined = layout.placed.get(
      id,
    )!.element.leastDensity;
    const mass: number | undefined = masses.get(id);
    if (
      least !== undefined &&
      mass !== undefined &&
      (least <= 0 ||
      mass < least * volume)
    )
      tell("range", [...layout.partPath(id), "leastDensity"],
        `${id} weighs ${mass} kg, less than ${least} kg/m3 over its ${volume} m3`, least);
  }
  const byPart: Map<string, number> = new Map();
  const moments: Map<string, IAutoMovieCombinePhysicalMassProperties.IPart> = new Map();
  let mass: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const piece of pieces) {
    const { element, part, frame, member } = piece;
    if (member !== undefined && !element.drawn) {
      const { nested, frame: at } = layout.placed.get(element.id)!;
      if (!nested || !Object.hasOwn(nested.model.masses, member)) continue;
      const child = nested.moments[member];
      byPart.set(part.id, nested.model.masses[member]!);
      if (!Object.hasOwn(nested.moments, member) || !child) continue;
      const centerOfMass = preparePoint({ position: at.translation, rotation: at.rotation })(
        child.centerOfMass,
      );
      moments.set(part.id, {
        ...child,
        centerOfMass,
        inertiaRotation: multiply(at.rotation, child.inertiaRotation),
      });
      mass += child.mass;
      first = add(first, scale(centerOfMass, child.mass));
      continue;
    }
    const matter: ReturnType<typeof shellMatter> | undefined = matters.get(
      piece,
    );
    const whole: number | undefined = masses.get(element.id);
    if (matter === undefined || whole === undefined) continue;
    const value: number = whole * (matter.volume / volumes.get(element.id)!);
    // Own part mass scaling can overflow binary64.
    if (value < 0 || value === Infinity) {
      tell(
        "range",
        [...layout.partPath(element.id), "mass"],
        `Invalid mass of ${part.id}`,
        value < 0 ? value : null,
      );
      continue;
    }
    const m: number = Math.max(value, least);
    if (m > value)
      issues.warnings.push({
        ...familyFinding("model.mass", "range", [...layout.partPath(element.id), "mass"], value,
          `${part.id} has a mass of ${value} kg and gets ${m} kg, the least that the correction of the model allows.`,
          "State the mass of the part, or a lower bound of the correction."),
        severity: "warning",
      });
    byPart.set(part.id, m);
    if (!m) continue;
    const centerOfMass: IAutoMovieVector3 = centers.get(part.id)!;
    mass += m;
    first = add(first, scale(centerOfMass, m));
    moments.set(part.id, {
      mass: m,
      centerOfMass,
      inertia: scale(matter.unit, m),
      inertiaRotation: multiply(frame.rotation, matter.inertiaRotation),
    });
  }
  // Own total mass or first moment sum can overflow binary64.
  if (
    mass === Infinity ||
    Math.abs(first.x) === Infinity ||
    Math.abs(first.y) === Infinity ||
    Math.abs(first.z) === Infinity
  )
    throw new RangeError("Nonfinite mass or first moment");
  if (!mass) return { ...empty, masses: Object.fromEntries(byPart) };
  const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [
    ...moments.values(),
  ];
  // One centred sphere must remain exactly concentric with its collision shape.
  const centerOfMass: IAutoMovieVector3 = rows.length === 1
    ? { ...rows[0]!.centerOfMass }
    : scale(first, 1 / mass);
  if (input.deferProperties && canDeferAggregateInertia(moments, centerOfMass)) {
    return {
      masses: Object.fromEntries(byPart),
      moments: Object.fromEntries(moments),
      properties: {
        mass,
        centerOfMass,
        inertia: { xx: 0, yy: 0, zz: 0, xy: 0, xz: 0, yz: 0 },
      },
    };
  }
  const tensor: number[][] = preparePhysicalInertiaTensor(rows)(
    rows,
    centerOfMass,
  );
  // Own inertia tensor assembly can overflow binary64.
  if (
    tensor.some((row: number[]): boolean => row.some((v: number): boolean => Math.abs(v) === Infinity))
  )
    throw new RangeError("Invalid mass tensor");
  return {
    masses: Object.fromEntries(byPart),
    moments: Object.fromEntries(moments),
    properties: {
      mass,
      centerOfMass,
      inertia: {
        xx: tensor[0]![0]!,
        yy: tensor[1]![1]!,
        zz: tensor[2]![2]!,
        xy: tensor[0]![1]!,
        xz: tensor[0]![2]!,
        yz: tensor[1]![2]!,
      },
    },
  };

  /** Give each part of `volumes` its share of what the model states. */
  function weigh(physics: IAutoMovieModelPhysics): void {
    /** Whether the total itself is told, so that a part that waits for it tells nothing. */
    let lost: boolean = false;
    let count: number = physics.pieces ?? 1;
    const wrongCount: boolean = count < 1 || !Number.isSafeInteger(count);
    if (
      wrongCount ||
      [physics.mass, physics.massPer, physics.density].filter((
      v,
    ) => v !== undefined).length > 1
    )
      tell("range", ["physics", ...(wrongCount ? ["pieces"] : [])],
        "Choose one measured mass basis and a whole number of pieces", wrongCount ? count : null);
    if (wrongCount) count = 1;
    // Of several bases the nearest to a scale stands: the whole mass, then its rate, then a density.
    const material: IAutoMovieModelSubstance | undefined = made(
      physics.material,
    );
    const bulk: number | undefined = physics.mass !== undefined || physics.massPer
      ? undefined
      : (physics.density ?? (physics.balance ? undefined : material?.density?.value));
    // A density that was not taken is told at the material.
    if (physics.density === undefined &&
      (!material ||
        (typeof physics.material !== "string" &&
        physics.material.density &&
        !material.density))) lost =
        true;
    let total: number | undefined = physics.mass === undefined
      ? undefined
      : physics.mass / count;
    const { massPer: rate } = physics;
    if (rate && total === undefined) {
      total = issues.attempt("model.mass", ["physics", "massPer"], () => {
        const part = layout.placed.get(rate.part);
        if (!part && issues.blocked.has(rate.part))
          throw issues.lost(rate.part);
        if (!part) throw new RangeError(`Missing measured part ${rate.part}`);
        return measuredMass(rate, part);
      });
      lost ||= total === undefined;
    }
    // A massPer derivation can overflow binary64.
    if (total !== undefined && (Math.abs(total) === Infinity || total < 0)) {
      tell(
        "range",
        ["physics", rate ? "massPer" : "mass"],
        "Invalid aggregate mass",
        total < 0 ? total : null,
      );
      total = undefined;
      lost = true;
    }
    const likeness: Map<string, string> = new Map();
    for (const [id, volume] of volumes) {
      const part = layout.placed.get(id)!;
      const path: Path = layout.partPath(id);
      const { share, density, hollow, massPer } = part.element;
      if (
        [part.element.mass, massPer, share, density].filter((v) => v !== undefined).length >
        1
      )
        tell("unsupported", path, `Conflicting mass assignments on ${id}`, id);
      const mass: number | undefined = part.element.mass ?? (massPer &&
        issues.attempt("model.mass", [...path, "massPer"], () => measuredMass(massPer, part)));
      if (mass === undefined && massPer) {
        open.add(id);
        continue;
      }
      // The volume a wall of no thickness encloses weighs nothing.
      if (
        hollow === true &&
        mass === undefined &&
        share === undefined &&
        (volumes.size > 1 ||
        bulk !== undefined)
      ) {
        tell(
          "reference",
          [...path, "hollow"],
          `The hollow part ${id} needs its own mass or share`,
          id,
        );
        open.add(id);
        continue;
      }
      if (
        typeof density === "object" &&
        mass === undefined &&
        share === undefined
      ) {
        likeness.set(id, density.as);
        continue;
      }
      const weight: number = volume *
        (typeof density === "number" ? density : 1);
      // Own density-volume product can overflow binary64.
      if (weight < 0 || weight === Infinity) {
        tell(
          "range",
          [...path, "density"],
          `Invalid material density on ${id}`,
          typeof density === "number" ? density : null,
        );
        if (mass === undefined) {
          open.add(id);
          continue;
        }
      }
      weights.set(id, weight);
      if (mass !== undefined) masses.set(id, mass);
      else if (share !== undefined && !physics.balance) {
        if (total !== undefined) masses.set(id, share * total);
        else {
          if (!lost)
            tell("reference", [...path, "share"], "A mass share needs a total", share);
          open.add(id);
        }
      } else if (bulk !== undefined) masses.set(id, weight * bulk);
      else if (share !== undefined) weights.set(id, share);
    }
    const vanishingStruts: ReadonlySet<string> = physics.shares?.length
      ? new Set(
          input.parts
            .filter((p) => p.shape.type === "strut" && p.shape.vanish)
            .map((p) => p.id),
        )
      : new Set();
    for (const [i, group] of (physics.shares ?? []).entries()) {
      const path: Path = ["physics", "shares", i];
      const own: Set<string> = new Set(group.parts);
      if (own.size !== group.parts.length || group.parts.some((
        id: string,
      ): boolean => !layout.placed.has(id) &&
          !issues.blocked.has(id) &&
          !vanishingStruts.has(id)) ||
        (group.mass !== undefined && group.share !== undefined))
        tell("unsupported", path, "A mass group needs distinct declared parts and one mass basis");
      const amount: number | undefined = group.mass ?? (group.share !== undefined && total !== undefined
        ? total * group.share : undefined);
      if (amount === undefined) {
        if (!lost) tell("reference", path, "Unresolved group mass");
        continue;
      }
      const ids: string[] = [...own].filter(
        (id: string): boolean => volumes.has(id) && !open.has(id),
      );
      // Without its parts a group has nothing to weigh, and those parts told why.
      if (
        ids.length ||
        ![...own].some((id) => issues.blocked.has(id) || open.has(id))
      )
        distribute(ids, amount, path);
    }
    for (const [id, other] of likeness) {
      const reference: number | undefined = masses.get(other);
      if (reference !== undefined) {
        masses.set(id, reference * volumes.get(id)! / volumes.get(other)!);
        continue;
      }
      const path: Path = [...layout.partPath(id), "density"];
      if (issues.blocked.has(other))
        issues.collect(issues.lost(other), "model.mass", path);
      else if (!open.has(other) && !lost)
        tell("reference", path, `Missing measured density for ${other}`, other);
      open.add(id);
    }
    const remaining: string[] = [...volumes.keys()].filter(
      (id: string): boolean => !masses.has(id) && !open.has(id),
    );
    let allocated: number = 0;
    for (const value of masses.values()) allocated += value;
    // Own aggregate mass sum can overflow binary64.
    if (Math.abs(allocated) === Infinity)
      throw new RangeError("Invalid aggregate mass");
    if (total === undefined) {
      if (remaining.length && !lost)
        tell("reference", ["physics"], `No mass source for ${remaining.join(", ")}`, remaining[0]);
      return;
    }
    if (
      physics.balance &&
      balance(physics.balance, total, remaining, allocated)
    )
      return;
    const rawRest: number = total - allocated;
    const rounding: number = (masses.size + 1) * Number.EPSILON * total;
    const rest: number =
      rawRest < 0 && rawRest >= -rounding ? 0 : rawRest;
    if (remaining.length)
      distribute(remaining, rest, ["physics", rate ? "massPer" : "mass"]);
    // Parts that are left out or without a mass explain the difference.
    else if (
      !issues.blocked.size &&
      !open.size &&
      Math.abs(rawRest) > rounding
    )
      tell("range", ["physics", rate ? "massPer" : "mass"], "Part masses do not equal the declared total", total);
  }

  /** Share an amount by weight between parts without a mass. */
  function distribute(
    parts: readonly string[],
    amount: number,
    path: Path,
  ): void {
    const ids: string[] = parts.filter((id) => {
      if (!masses.has(id)) return true;
      tell("unsupported", path, `Overlapping mass groups for ${id}`, id);
      return false;
    });
    const sum: number = ids.reduce(
      (s: number, id: string): number => s + weights.get(id)!,
      0,
    );
    // Own weight sum or amount multiplication can overflow binary64.
    if (
      amount < 0 ||
      amount === Infinity ||
      sum === Infinity ||
      (!sum &&
      amount)
    ) {
      tell(
        "range",
        path,
        "No mass-bearing material",
        Math.abs(amount) === Infinity ? null : amount,
      );
      for (const id of ids) open.add(id);
      return;
    }
    for (const id of ids)
      masses.set(id, sum ? weights.get(id)! / sum * amount : 0);
  }

  /** Split the total so that it balances, or tell why it cannot. */
  function balance(
    spec: IAutoMovieModelPhysics.IBalance, total: number, remaining: readonly string[], allocated: number,
  ): boolean {
    const path: Path = ["physics", "balance"];
    const shares = issues.attempt("model.mass", path, () => {
      const { origin, normal } = balancePlane(spec.at, total);
      const group: Set<string> = new Set(spec.against);
      for (const name of group) if (!volumes.has(name)) {
        if (issues.blocked.has(name)) throw issues.lost(name);
        throw new RangeError(`Unknown balance part ${name}`);
      }
      const a: string[] = remaining.filter((id: string): boolean => group.has(id));
      const b: string[] = remaining.filter((id: string): boolean => !group.has(id));
      const left: number = arm(a, origin, normal);
      const right: number = arm(b, origin, normal);
      if (allocated || left * right > 0 || left === right)
        throw new RangeError("Balance plane cannot separate both groups");
      return { a, b, share: right / (right - left) };
    });
    if (!shares) return false;
    distribute(shares.a, shares.share * total, path);
    distribute(shares.b, (1 - shares.share) * total, path);
    return true;
  }

  function balancePlane(
    at: IAutoMovieModelPhysics.IBalance["at"], total: number,
  ): { origin: IAutoMovieVector3; normal: IAutoMovieVector3 } {
    if (!("about" in at)) {
      const plane: IAutoMovieTransform = layout.anchor(at);
      return {
        origin: plane.translation,
        normal: rotateVector(plane.rotation, { x: 0, y: 1, z: 0 }),
      };
    }
    // Level moments about the axis: total * reach of the centre = bears * reach of the support.
    const axis: IAutoMovieVector3 = layout.anchor(at.about).translation;
    const reach: IAutoMovieVector3 = {
      ...subtract(layout.anchor(at.support).translation, axis),
      y: 0,
    };
    return { origin: add(axis, scale(reach, at.bears / total)), normal: reach };
  }

  function arm(
    ids: readonly string[],
    origin: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): number {
    const idSet: ReadonlySet<string> = new Set(ids);
    let moment: number = 0;
    let sum: number = 0;
    for (const [{ element, part }, { volume }] of matters) {
      if (!idSet.has(element.id)) continue;
      const weight: number = weights.get(element.id)! * volume /
        volumes.get(element.id)!;
      moment += weight * dot(subtract(centers.get(part.id)!, origin), normal);
      sum += weight;
    }
    if (sum <= 0) throw new RangeError("Balance group has no weight");
    return moment / sum;
  }
}
