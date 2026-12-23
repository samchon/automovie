import type {
  IAutoMovieCombinePhysicalMassProperties, IAutoMovieCompiledModel, IAutoMovieModelPhysics,
  IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { physicalMaterial } from "../physical-material/physicalMaterial";
import { multiply, rotateVector } from "../rotation/quaternion";
import { add, dot, scale, subtract } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import { measuredMass } from "./measuredMass";
import type { placeModel } from "./placeModel";
import { shellMatter } from "./shellMatter";

export function modelMass(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[],
): {
  masses: IAutoMovieCompiledModel["masses"];
  properties: IAutoMovieCompiledModel.IMassProperties | null;
  moments: IModelRecord["moments"];
} {
  const physics: IAutoMovieModelPhysics | null = input.physics;
  const empty = { masses: {}, properties: null, moments: {} };
  if (!physics) return empty;
  if (input.correction && (input.correction.minimum <= 0 || !input.correction.source))
    throw new RangeError("A mass correction requires a positive bound and a source");
  const volumes: Map<string, number> = new Map();
  const weights: Map<string, number> = new Map();
  const masses: Map<string, number> = new Map();
  const centers: Map<string, IAutoMovieVector3> = new Map();
  const matters: Map<IModelPiece, ReturnType<typeof shellMatter>> = new Map();
  for (const piece of pieces) {
    if (piece.member !== undefined || piece.element.drawn || !piece.form.volume) continue;
    const name: string = piece.element.id;
    const { hollow } = piece.element;
    if (hollow !== undefined && volumes.has(name)) throw new RangeError(`The hollow part ${name} is no single convex solid`);
    const matter: ReturnType<typeof shellMatter> = hollow === undefined ? piece.form : shellMatter(piece.form, hollow, name);
    matters.set(piece, matter);
    volumes.set(name, (volumes.get(name) ?? 0) + matter.volume);
    const center: IAutoMovieVector3 = preparePoint({
      position: piece.frame.translation, rotation: piece.frame.rotation,
    })(matter.centroid);
    centers.set(piece.part.id, center);
  }
  const piecesPerUnit: number = physics.pieces ?? 1;
  if (piecesPerUnit < 1 || !Number.isSafeInteger(piecesPerUnit) ||
    [physics.mass, physics.massPer, physics.density].filter((v) => v !== undefined).length > 1)
    throw new RangeError("Choose one measured mass basis and a whole number of pieces");
  const bulk: number | undefined = physics.density ?? (physics.mass === undefined && !physics.massPer && !physics.balance
    ? physicalMaterial(physics.material).density?.value : undefined);
  let total: number | undefined = physics.mass === undefined ? undefined : physics.mass / piecesPerUnit;
  if (physics.massPer) {
    const part = layout.placed.get(physics.massPer.part);
    if (!part) throw new RangeError(`Missing measured part ${physics.massPer.part}`);
    total = measuredMass(physics.massPer, part);
  }
  const likeness: Map<string, string> = new Map();
  for (const [id, volume] of volumes) {
    const part = layout.placed.get(id)!;
    const { share, density, hollow, massPer } = part.element;
    if ([part.element.mass, massPer, share, density].filter((v) => v !== undefined).length > 1)
      throw new RangeError(`Conflicting mass assignments on ${id}`);
    const mass: number | undefined = massPer ? measuredMass(massPer, part) : part.element.mass;
    // The volume a wall of no thickness encloses weighs nothing.
    if (hollow === true && mass === undefined && share === undefined && (volumes.size > 1 || bulk !== undefined))
      throw new RangeError(`The hollow part ${id} needs its own mass or share`);
    if (typeof density === "object") {
      likeness.set(id, density.as);
      continue;
    }
    const weight: number = volume * (density ?? 1);
    // Own density-volume product can overflow binary64.
    if (weight < 0 || weight === Infinity) throw new RangeError(`Invalid material density on ${id}`);
    weights.set(id, weight);
    if (mass !== undefined) masses.set(id, mass);
    else if (share !== undefined && !physics.balance) {
      if (total === undefined) throw new RangeError("A mass share needs a total");
      masses.set(id, share * total);
    } else if (bulk !== undefined) masses.set(id, weight * bulk);
    else if (share !== undefined) weights.set(id, share);
  }
  for (const group of physics.shares ?? []) {
    if (new Set(group.parts).size !== group.parts.length ||
      group.parts.some((id: string): boolean => !layout.placed.has(id) &&
        !input.parts.some((p) => p.id === id && p.shape.type === "strut" && p.shape.vanish)) ||
      (group.mass !== undefined && group.share !== undefined))
      throw new RangeError("A mass group needs distinct declared parts and one mass basis");
    const amount: number | undefined = group.mass ?? (group.share !== undefined && total !== undefined
      ? total * group.share : undefined);
    if (amount === undefined) throw new RangeError("Unresolved group mass");
    distribute(group.parts.filter((id: string): boolean => volumes.has(id)), amount);
  }
  for (const [id, other] of likeness) {
    const reference: number | undefined = masses.get(other);
    if (reference === undefined) throw new RangeError(`Missing measured density for ${other}`);
    masses.set(id, reference * volumes.get(id)! / volumes.get(other)!);
  }
  const remaining: string[] = [...volumes.keys()].filter((id: string): boolean => !masses.has(id));
  let allocated: number = 0;
  for (const value of masses.values()) allocated += value;
  // Own aggregate mass sum or massPer derivation can overflow binary64.
  if (Math.abs(allocated) === Infinity || (total !== undefined && (Math.abs(total) === Infinity || total < 0)))
    throw new RangeError("Invalid aggregate mass");
  if (total === undefined && remaining.length)
    throw new RangeError(`No mass source for ${remaining.join(", ")}`);
  if (total !== undefined && physics.balance) {
    const { origin, normal } = balancePlane(physics.balance.at, total);
    const group: Set<string> = new Set(physics.balance.against);
    for (const name of group) if (!volumes.has(name)) throw new RangeError(`Unknown balance part ${name}`);
    const a: string[] = remaining.filter((id: string): boolean => group.has(id));
    const b: string[] = remaining.filter((id: string): boolean => !group.has(id));
    const left: number = arm(a, origin, normal);
    const right: number = arm(b, origin, normal);
    if (allocated || left * right > 0 || left === right) throw new RangeError("Balance plane cannot separate both groups");
    const share: number = right / (right - left);
    distribute(a, share * total);
    distribute(b, (1 - share) * total);
  } else if (total !== undefined) {
    const rest: number = total - allocated;
    if (remaining.length) distribute(remaining, rest);
    else if (Math.abs(rest) > (masses.size + 1) * Number.EPSILON * total)
      throw new RangeError("Part masses do not equal the declared total");
  }
  for (const [id, volume] of volumes) {
    const least: number | undefined = layout.placed.get(id)!.element.leastDensity;
    if (least !== undefined && (least <= 0 || masses.get(id)! < least * volume))
      throw new RangeError(`${id} weighs ${masses.get(id)!} kg, less than ${least} kg/m3 over its ${volume} m3`);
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
      const centerOfMass = preparePoint({ position: at.translation, rotation: at.rotation })(child.centerOfMass);
      moments.set(part.id, { ...child, centerOfMass, inertiaRotation: multiply(at.rotation, child.inertiaRotation) });
      mass += child.mass;
      first = add(first, scale(centerOfMass, child.mass));
      continue;
    }
    const matter: ReturnType<typeof shellMatter> | undefined = matters.get(piece);
    if (matter === undefined) continue;
    const value: number = masses.get(element.id)! * (matter.volume / volumes.get(element.id)!);
    // Own part mass scaling can overflow binary64.
    if (value < 0 || value === Infinity) throw new RangeError(`Invalid mass of ${part.id}`);
    const m: number = Math.max(value, input.correction?.minimum ?? 0);
    byPart.set(part.id, m);
    if (!m) continue;
    const centerOfMass: IAutoMovieVector3 = centers.get(part.id)!;
    mass += m;
    first = add(first, scale(centerOfMass, m));
    moments.set(part.id, { mass: m, centerOfMass, inertia: scale(matter.unit, m),
      inertiaRotation: multiply(frame.rotation, matter.inertiaRotation) });
  }
  // Own total mass or first moment sum can overflow binary64.
  if (mass === Infinity || Math.abs(first.x) === Infinity || Math.abs(first.y) === Infinity || Math.abs(first.z) === Infinity)
    throw new RangeError("Nonfinite mass or first moment");
  if (!mass) return { ...empty, masses: Object.fromEntries(byPart) };
  const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [...moments.values()];
  // One centred sphere must remain exactly concentric with its collision shape.
  const centerOfMass: IAutoMovieVector3 = rows.length === 1 ? { ...rows[0]!.centerOfMass } : scale(first, 1 / mass);
  const tensor: number[][] = preparePhysicalInertiaTensor(rows)(rows, centerOfMass);
  // Own inertia tensor assembly can overflow binary64.
  if (tensor.some((row: number[]): boolean => row.some((v: number): boolean => Math.abs(v) === Infinity)))
    throw new RangeError("Invalid mass tensor");
  return { masses: Object.fromEntries(byPart), moments: Object.fromEntries(moments),
    properties: { mass, centerOfMass, inertia: {
      xx: tensor[0]![0]!, yy: tensor[1]![1]!, zz: tensor[2]![2]!,
      xy: tensor[0]![1]!, xz: tensor[0]![2]!, yz: tensor[1]![2]!,
    } } };

  function distribute(ids: readonly string[], amount: number): void {
    const sum: number = ids.reduce((s: number, id: string): number => s + weights.get(id)!, 0);
    // Own weight sum or amount multiplication can overflow binary64.
    if (amount < 0 || amount === Infinity || sum === Infinity || (!sum && amount))
      throw new RangeError("No mass-bearing material");
    for (const id of ids) {
      if (masses.has(id)) throw new RangeError(`Overlapping mass groups for ${id}`);
      masses.set(id, sum ? weights.get(id)! / sum * amount : 0);
    }
  }

  function balancePlane(
    at: IAutoMovieModelPhysics.IBalance["at"], total: number,
  ): { origin: IAutoMovieVector3; normal: IAutoMovieVector3 } {
    if (!("about" in at)) {
      const plane: IAutoMovieTransform = layout.anchor(at);
      return { origin: plane.translation, normal: rotateVector(plane.rotation, { x: 0, y: 1, z: 0 }) };
    }
    // Level moments about the axis: total * reach of the centre = bears * reach of the support.
    const axis: IAutoMovieVector3 = layout.anchor(at.about).translation;
    const reach: IAutoMovieVector3 = { ...subtract(layout.anchor(at.support).translation, axis), y: 0 };
    return { origin: add(axis, scale(reach, at.bears / total)), normal: reach };
  }

  function arm(ids: readonly string[], origin: IAutoMovieVector3, normal: IAutoMovieVector3): number {
    let moment: number = 0;
    let sum: number = 0;
    for (const [{ element, part }, { volume }] of matters) {
      if (!ids.includes(element.id)) continue;
      const weight: number = weights.get(element.id)! * volume / volumes.get(element.id)!;
      moment += weight * dot(subtract(centers.get(part.id)!, origin), normal);
      sum += weight;
    }
    if (sum <= 0) throw new RangeError("Balance group has no weight");
    return moment / sum;
  }
}
