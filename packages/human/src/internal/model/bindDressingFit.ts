import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieSoftBounds,
} from "@automovie/interface";

import type { IGarmentTouch } from "../garment-follow/IGarmentTouch";
import { prepareGarmentFollow } from "../garment-follow/prepareGarmentFollow";
import { prepareGarmentSettle } from "../garment-follow/prepareGarmentSettle";
import { prepareGarmentSheet } from "../garment-follow/prepareGarmentSheet";
import { prepareGarmentTouch } from "../garment-follow/prepareGarmentTouch";
import { garmentWearerRows } from "../garment-wearer/garmentWearerRows";
import { bounds } from "./bounds";
import { garmentStretchAdmitted } from "./garmentStretchAdmitted";
import { garmentSurfaceBinding } from "./garmentSurfaceBinding";
import { humanFinding } from "./humanFinding";
import { measureDressingCoverage } from "./measureDressingCoverage";
import { readRigidMotion } from "./readRigidMotion";
import { separated } from "./separated";

/**
 * Bind each supported patch once. The skin carries a sewn garment into a pose,
 * and there the garment settles on the skin and on those beneath it. Measure
 * extension, separation and coverage after rounding to the requested draw
 * buffers, including for a translation. On request a solver also measures how
 * each garment lies on the skin and on those beneath it.
 *
 * A layer that cannot be drawn is left out by itself, and a region that no layer covers
 * keeps none from being bound. Both are told beside the fit.
 *
 * @param declarations The declared layers, of which some may not be placed.
 */
export function bindDressingFit(
  wearer: IAutoMovieModelProducts["wearer"],
  declarations: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  placed: IAutoMovieModelProducts["layers"],
  coverage: IAutoMovieDressing["coverage"],
  vertices?: readonly number[],
  covered?: (triangle: number, layer: string) => void,
  solver?: IAutoMovieGarmentSolver,
): IAutoMovieResult<
  IAutoMovieGarmentStretchFit,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGarmentStretchFit | null
> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const layers: IAutoMovieGarmentStretchFit.ILayer[] = [];
  const worn: {
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>;
    readonly cut: IAutoMovieModelProducts.ILayer["cut"];
  }[] = [];
  for (const layer of placed) {
    const index: number = declarations.findIndex(({ id }) => id === layer.id);
    const declared = declarations[index]!;
    const color: string | undefined = declared.color;
    const { positions, indices } = layer.surface.mesh;
    if (!color || !indices) {
      errors.push(
        humanFinding(
          "human.fit",
          "reference",
          ["layers", index, color ? "garment" : "color"],
          "an indexed garment with an opaque colour",
          "The draw layer is incomplete.",
        ),
      );
      continue;
    }
    worn.push({ declared, cut: layer.cut });
    layers.push({
      name: layer.id,
      color: AutoMovieGeometryMath.srgbHexToLinearColor(color),
      positions: Float64Array.from(positions),
      indices: [...indices],
    });
  }
  for (const [index, region] of coverage?.regions.entries() ?? []) {
    const present: boolean = layers.some(({ name }): boolean => region.by.includes(name));
    if (!present) errors.push(humanFinding("human.fit", "reference", ["coverage", "regions", index],
      "a garment assigned to this region", `${region.name}: No layer covers the requested region.`, region.name));
  }
  if (errors.length && !layers.length) return { success: false, value: null, errors };
  const rest: Float64Array = Float64Array.from(wearer.positions);
  const neutral: IAutoMovieModelProducts["wearer"] = {
    positions: rest,
    indices: Uint32Array.from(wearer.indices),
    joints: structuredClone(wearer.joints),
    ...(wearer.physicalVertices && { physicalVertices: structuredClone(wearer.physicalVertices) }),
  };
  const selected: Set<number> | undefined = vertices && new Set(vertices);
  const requirements: IAutoMovieDressing["coverage"] = structuredClone(
    coverage,
  );
  const topology: IAutoMovieGarmentStretchFit.ILayer[] = structuredClone(
    layers,
  );
  const charts: Float64Array[] = layers.map(
    (layer: IAutoMovieGarmentStretchFit.ILayer): Float64Array =>
      layer.positions.slice(),
  );
  const limits = worn.map(({ declared: layer, cut }) => ({
    clearance: layer.clearance, thickness: layer.fabric.thickness, stretch: layer.stretch,
    fabric: structuredClone(layer.fabric),
    sewn: cut.holds.length > 0 || cut.topology!.seams.length > 0 ||
      cut.pattern.panels.length > 1,
    flat: structuredClone(cut.topology!),
    held: cut.holds.map(({ opening }) => opening),
    fastened: new Set(layer.fastened),
  }));
  const indices = limits.map(({ flat }) =>
    flat.indices.map((row) => flat.particles[row]!),
  );
  // A neutral read needs no deformation map. On the first deformation share
  // the skin hierarchy among all sewn layers, keeping the flat patch law
  // for a single rigid chart. The cloth follows all of the skin: `vertices`
  // only names what a tape reads, and sleeves lie beyond it.
  let follow: ReturnType<typeof prepareGarmentFollow> | undefined;
  let bearer: IGarmentTouch | undefined;
  const surfaces: IGarmentTouch[] = [];
  const bindingErrors: string[][] = [];
  const bindings: ReturnType<typeof garmentSurfaceBinding>[] = [];
  function bind(index: number): ReturnType<typeof garmentSurfaceBinding> {
    if (index in bindings) return bindings[index];
    const chart = charts[index]!;
    if (!limits[index]!.sewn) {
      bindings[index] = garmentSurfaceBinding(neutral, chart);
      return bindings[index];
    }
    follow ??= prepareGarmentFollow(neutral);
    if (!follow.success) {
      bindingErrors[index] = follow.errors.map(({ reason }) => reason);
      return undefined;
    }
    const bound = follow.value(chart);
    if (!bound.success) {
      bindingErrors[index] = bound.errors.map(({ reason }) => reason);
      return undefined;
    }
    const { clearance, thickness, stretch, flat: { flat, particles, closures = [], overlays = [], rims }, fastened, held } = limits[index]!;
    const settle = prepareGarmentSettle({
      chart: gather(chart, index), indices: indices[index]!,
      flat: limits[index]!.flat.indices.map((row) => flat[row]!), stretch,
      held: rims.flatMap((rim) => rim.particles.filter((_, i) => held.includes(rim.names[i]!))),
      ties: [
        ...closures.filter(({ id }) => fastened.has(id)).map((
          { left, right },
        ) => [particles[left]!, particles[right]!] as const),
        ...overlays.flatMap(({ above, below }) => above.map((row, i) => [particles[row]!, particles[below[i]!]!] as const)),
      ],
      under: [
        { touch: skinTouch(), gap: clearance, solid: true },
        ...limits.slice(0, index).map((lower, i) => ({
          touch: surfaces[i] ??= prepareGarmentTouch(
            prepareGarmentSheet(indices[i]!, lower.flat.masses.length), gather(charts[i]!, i)),
          gap: (lower.thickness + thickness) / 2, solid: false,
        })),
      ],
    });
    const carried: Float64Array = new Float64Array(chart.length);
    const apply = (skin: ArrayLike<number>, output: Float32Array): boolean => {
      bound.value(skin, carried);
      const settled: Float64Array = gather(carried, index);
      settle(settled);
      for (const [row, id] of particles.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          output[3 * row + axis] = settled[3 * id + axis]!;
      return true;
    };
    bindings[index] = apply;
    return apply;
  }
  /** The skin as a surface that cloth rests on. */
  function skinTouch(): IGarmentTouch {
    if (bearer) return bearer;
    const shared: Uint32Array | undefined = garmentWearerRows(neutral);
    const source: Uint32Array = Uint32Array.from(
      neutral.indices,
      (row) => shared?.[row] ?? row,
    );
    bearer =
      prepareGarmentTouch(prepareGarmentSheet(source, rest.length / 3), rest);
    return bearer;
  }
  /** The places of a layer's particles, of which every draw row on a seam has a copy. */
  function gather(rows: Float64Array, index: number): Float64Array {
    const { masses, particles } = limits[index]!.flat;
    const places: Float64Array = new Float64Array(3 * masses.length);
    for (const [row, id] of particles.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        places[3 * id +
        axis] = rows[3 * row +
        axis]!;
    return places;
  }
  let neutralReport: IAutoMovieGarmentStretchFit.IReport | undefined;
  // Keep only the last deformed pose in addition to the immutable rest.
  // Draw buffers belong to the caller, so neither their contents nor the
  // identity of a mutable skin array is evidence of an unchanged pose.
  let posed: {
    skin: Float64Array;
    draw: Float32Array[];
    report: IAutoMovieGarmentStretchFit.IReport;
  } | undefined;
  function update(
    skin: ArrayLike<number>, buffers: readonly Float32Array[], touching: boolean = false,
  ): IAutoMovieGarmentStretchFit.IReport {
    const findings: string[] = [];
    /** Give up on this pose, with what was found before. */
    function refuse(...reasons: readonly string[]): IAutoMovieGarmentStretchFit.IReport {
      return { success: false, regions: [], findings: [...findings, ...reasons] };
    }
    function tear(index: number): IAutoMovieGarmentStretchFit.IReport {
      return refuse(topology[index]!.name + ": a drawn vertex is not finite, or the copies of one along a seam lie apart.");
    }
    if (skin.length !== rest.length)
      return refuse(`The posed skin has ${skin.length} numbers, and the neutral one ${rest.length}.`);
    if (buffers.length !== charts.length)
      return refuse(`${charts.length} garments need a buffer each, and ${buffers.length} were given.`);
    const delta: number[] = [
      skin[0]! - rest[0]!,
      skin[1]! - rest[1]!,
      skin[2]! - rest[2]!,
    ];
    // Detects arithmetic overflow in the translation delta.
    if (
      Math.abs(delta[0]!) === Infinity ||
      Math.abs(delta[1]!) === Infinity ||
      Math.abs(delta[2]!) === Infinity
    )
      return refuse("The skin has moved too far for a number.");
    let translation: boolean = true;
    let repeated = posed !== undefined;
    for (let i: number = 0; i < skin.length; ++i) {
      if (repeated && !Object.is(skin[i], posed!.skin[i])) repeated = false;
      if (
        translation &&
        (skin[i]! - rest[i]! !== delta[i %
        3]! ||
        skin[i]! - delta[i %
        3]! !== rest[i]!)
      )
        translation = false;
    }
    const used: Set<ArrayBufferLike> = new Set();
    if (ArrayBuffer.isView(skin)) used.add(skin.buffer);
    for (const [index, buffer] of buffers.entries()) {
      if (used.has(buffer.buffer))
        return refuse(topology[index]!.name + ": its buffer shares its memory with another one.");
      if (buffer.length !== charts[index]!.length)
        return refuse(`${topology[index]!.name}: its buffer has ${buffer.length} numbers in place of ${charts[index]!.length}.`);
      used.add(buffer.buffer);
    }
    if (repeated && posed && (!touching || posed.report.contacts)) {
      for (const [i, draw] of posed.draw.entries()) buffers[i]!.set(draw);
      return structuredClone(posed.report);
    }
    // Reproduce the exact same Float32 draw from our private chart snapshot.
    // A nonzero translation can round differently and needs fresh evidence.
    const unchanged = !covered &&
      translation &&
      delta.every((value) => value === 0);
    if (unchanged && neutralReport && (!touching || neutralReport.contacts)) {
      for (const [i, chart] of charts.entries()) buffers[i]!.set(chart);
      return structuredClone(neutralReport);
    }
    // A skin that turns and moves as one piece carries its cloth along as it is.
    const motion: ReturnType<typeof readRigidMotion> = translation
      ? null
      : readRigidMotion(rest, skin);
    if (!translation && !motion) {
      // Every layer reads its rest from the neutral surfaces, before any of them moves.
      for (const index of charts.keys()) bind(index);
      bearer?.pose(skin);
    }
    const body: IAutoMovieSoftBounds = bounds(skin);
    const boxes: IAutoMovieSoftBounds[] = [];
    const poses: Float64Array[] = [];
    function welded(i: number): Float64Array | null {
      if (poses[i]) return poses[i];
      const { masses, particles } = limits[i]!.flat;
      const pose = new Float64Array(3 * masses.length);
      const written = new Uint8Array(masses.length);
      const draw = buffers[i]!;
      for (const [row, id] of particles.entries()) {
        const base = 3 * id;
        const src = 3 * row;
        const x = draw[src]!;
        const y = draw[src + 1]!;
        const z = draw[src + 2]!;
        // Detects float32 conversion overflow in draw buffers.
        if (
          Math.abs(x) === Infinity ||
          Math.abs(y) === Infinity ||
          Math.abs(z) === Infinity
        )
          return null;
        if (written[id] === 1) {
          if (pose[base] !== x || pose[base +
            1] !== y || pose[base +
            2] !== z)
            return null;
        } else {
          pose[base] = x;
          pose[base + 1] = y;
          pose[base + 2] = z;
          written[id] = 1;
        }
      }
      for (let id = 0; id < masses.length; ++id)
        if (written[id] === 0) return null;
      poses[i] = pose;
      return pose;
    }
    for (const [index, chart] of charts.entries()) {
      const buffer: Float32Array = buffers[index]!;
      if (translation) {
        for (let i: number = 0; i < chart.length; ++i)
          buffer[i] = chart[i]! + delta[i %
          3]!;
      } else if (motion && limits[index]!.sewn) motion(chart, buffer);
      else {
        const binding = bind(index);
        if (binding && limits[index]!.sewn) {
          // The surfaces below settled before this layer, which rests on them.
          for (let i: number = 0; i < index; ++i) {
            const positions: Float64Array | null = welded(i);
            if (!positions) return tear(i);
            surfaces[i]!.pose(positions);
          }
        }
        if (!binding?.(skin, buffer))
          return refuse(...bindingErrors[index] ?? [topology[index]!.name + ": cannot follow the skin."]);
      }
      const limit = limits[index]!;
      if (!garmentStretchAdmitted(limit.flat, buffer, limit.stretch)) {
        // Detects float32 conversion overflow in the draw positions.
        for (let i: number = 0; i < buffer.length; ++i)
          if (Math.abs(buffer[i]!) === Infinity) return tear(index);
        findings.push(
          topology[index]!.name + ": collapsed or overstretched draw triangle.",
        );
      }
      const box: IAutoMovieSoftBounds = bounds(buffer);
      const overlap = !separated(box, body, limit.clearance) || boxes.some(
        (other: IAutoMovieSoftBounds, i: number): boolean =>
          !separated(box, other, (limits[i]!.thickness + limit.thickness) / 2),
      );
      if (overlap || (solver && (!translation || limit.sewn))) {
        if (!solver) return refuse("Overlapping bounds require a clearance solver.");
        const pose = welded(index);
        if (!pose) return tear(index);
        const under: IAutoMovieGarmentSolver.IObstacle[] = [];
        for (let i = 0; i < index; ++i) {
          const clearance = (limits[i]!.thickness + limit.thickness) / 2;
          if (separated(box, boxes[i]!, clearance)) continue;
          const positions = welded(i);
          if (!positions) return tear(i);
          under.push({ positions, indices: indices[i]!, clearance });
        }
        const clear = solver.prepareClearance({
          support: {
            wearer: { ...neutral, positions: skin },
            fabric: limit.fabric,
            clearance: limit.clearance,
          },
          under,
          indices: indices[index]!,
          count: limit.flat.masses.length,
        });
        const errors = clear.success ? clear.value(pose) : clear.errors;
        if (errors) for (const { reason } of errors)
          findings.push(topology[index]!.name + ": " + reason);
      }
      boxes.push(box);
    }
    const contacts: IAutoMovieGarmentStretchFit.IContact[] | undefined = solver && touching
      ? []
      : undefined;
    if (solver && contacts) {
      const beneath: {
        inner: string | null; thickness: number; measure: ReturnType<IAutoMovieGarmentSolver["prepareGap"]>;
      }[] = [
        {
          inner: null,
          thickness: 0,
          measure: solver.prepareGap({
            inner: { positions: skin, indices: neutral.indices },
            solid: true,
          }),
        },
      ];
      for (const [i, { thickness }] of limits.entries()) {
        const positions = welded(i);
        if (!positions) return tear(i);
        const surface: IAutoMovieGarmentSolver.ISurface = {
          positions,
          indices: indices[i]!,
        };
        const outer: string = topology[i]!.name;
        for (const { inner, thickness: under, measure } of beneath) {
          const { distance, at } = measure(surface);
          contacts.push({
            inner,
            outer,
            gap: distance - (thickness + under) / 2,
            at,
          });
        }
        if (i + 1 < limits.length)
          beneath.push({ inner: outer, thickness, measure: solver.prepareGap({ inner: surface, solid: false }) });
      }
    }
    const covering = requirements
      ? measureDressingCoverage(
          neutral,
          skin,
          topology,
          buffers,
          requirements,
          selected,
          findings.length ? undefined : covered,
        )
      : { success: true, regions: [] };
    const report: IAutoMovieGarmentStretchFit.IReport = contacts
      ? { ...covering, contacts }
      : covering;
    if (findings.length) return { ...report, success: false, findings };
    if (unchanged) neutralReport = structuredClone(report);
    else if (!covered) {
      if (!posed) posed = {
        skin: Float64Array.from(skin), draw: buffers.map((buffer) => buffer.slice()),
        report: structuredClone(report),
      };
      else {
        posed.skin.set(skin);
        for (const [i, draw] of posed.draw.entries()) draw.set(buffers[i]!);
        posed.report = structuredClone(report);
      }
    }
    return report;
  }
  const value: IAutoMovieGarmentStretchFit = { layers, update };
  return errors.length ? { success: false, value, errors } : { success: true, value };
}
