import type {
  IAutoMovieModelAnchor, IAutoMovieModelShapeFoliage, IAutoMovieTransform,
} from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { meshOf } from "../mesh-building/meshOf";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply, prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3/add";
import { foliageBlade } from "./foliageBlade";
import { foliagePlacement } from "./foliagePlacement";
import { plantForm } from "./plantForm";

/** A part owns one indexed mesh. Each logical blade has a stable counter block, even when crossed. */
export function foliageForm(
  id: string, shape: IAutoMovieModelShapeFoliage, part: (name: string) => IModelPlacement,
  anchor: (a: IAutoMovieModelAnchor) => IAutoMovieTransform,
): IModelForm {
  const { seed, blade, place, vary, shade, stem } = shape;
  const { area, stations, profile: buildProfile } = foliageBlade(blade);
  const { frame, count, unit, read } = foliagePlacement(place, area, part, anchor);
  const copies: number = blade.crossed ? 2 : 1;
  const columns: number = blade.cup ? 3 : 2;
  const pointed = Number(!blade.widths[0]!.width) + Number(!blade.widths.at(-1)!.width);
  const vertices = columns * stations - pointed * (columns - 1);
  const triangles = (2 * (stations - 1) - pointed) * (columns - 1);
  const failure = formCapacityFailure(count * copies * vertices, count * copies * triangles * 3,
    { vertices: 0xffffffff, indices: 0xffffffff });
  if (failure) throw new FormFailure("model.foliage", failure.errors);
  // Own shade cell squaring `shade.cell ** 2` can overflow binary64.
  if (!Number.isInteger(count) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
    (vary?.tone ?? 0) < 0 || (vary?.tone ?? 0) > 1 || (vary?.size ?? 0) < 0 || (vary?.size ?? 0) >= 1 ||
    (vary?.bend ?? 0) < 0 || (vary?.turn ?? 0) < 0 || (vary?.pitch ?? 0) < 0 ||
    (shade !== undefined && (shade.cell <= 0 || shade.cell ** 2 <= 0 || shade.cell ** 2 === Infinity)))
    throw new RangeError("Invalid foliage count, seed, variation or shade cell");
  if (stem && (stem.length <= 0 || stem.radius <= 0 || (stem.tip ?? stem.radius) <= 0 || stem.stiffness <= 0 ||
    stem.density <= 0 || stem.damping <= 0 || stem.damping >= 1))
    throw new RangeError("Invalid blade stem");
  const profile = buildProfile();
  const random = createRandom(deriveSeed(String(seed), "foliage", id));
  const yaw = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const tilt = prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const tones: number[] = [];
  const cells = new Map<string, { i: number; height: number; projected: number }[]>();
  const world = preparePoint({ position: frame.translation, rotation: frame.rotation });
  for (let i: number = 0; i < count; ++i) {
    const base: number = 7 * i;
    const sample = read(i, random.float(base), random.float(base + 1));
    const signed = (k: number, amount: number = 0): number => amount ? (2 * random.float(base + k) - 1) * amount : 0;
    const size = unit * sample.size * (1 + signed(2, vary?.size));
    const arc = (blade.bend + signed(3, vary?.bend)) * (Math.PI / 180);
    const pitch = tilt(sample.pitch + signed(4, vary?.pitch));
    const direction = multiply(sample.frame.rotation, yaw(sample.turn + signed(5, vary?.turn)));
    const origin = add(sample.frame.translation, rotateVector(direction, { x: 0, y: 0, z: sample.radius }));
    const rotation = multiply(direction, pitch);
    if (shade || vary?.tone) tones.push(1 - (vary?.tone ?? 0) * random.float(base + 6));
    const length = blade.length * size;
    for (let copy = 0; copy < copies; ++copy) {
      const point = preparePoint({ position: origin, rotation: copy ? multiply(rotation, yaw(90)) : rotation });
      let previous: number = 0;
      let tip: boolean = false;
      for (const { at, width } of profile) {
        const offset = positions.length / 3;
        const a = at * arc;
        const sin = Math.sin(a);
        const cos = Math.cos(a);
        // The half-angle form retains the deflection as the midrib approaches a straight line.
        const y = a ? length * at * (sin / a) : length * at;
        const z = a ? -length * at * (2 * Math.sin(a / 2) ** 2 / a) : 0;
        const twist = (blade.twist ?? 0) * at * (Math.PI / 180);
        for (let k = 0; k < (width ? columns : 1); ++k) {
          const u = width ? k / (columns - 1) : 0.5;
          const x = width * (u - 0.5) * size;
          const rise = (blade.cup ?? 0) * x * x;
          const lift = rise * Math.cos(twist) - x * Math.sin(twist);
          const p = point({ x: x * Math.cos(twist) + rise * Math.sin(twist),
            y: y + sin * lift, z: z + cos * lift });
          positions.push(p.x, p.y, p.z);
          uvs.push(u, at);
        }
        if (at > 0) for (let k = 0; k < columns - 1; ++k) {
          const lower = tip ? previous : previous + k;
          const upper = width ? offset + k : offset;
          if (!tip) indices.push(lower, lower + 1, upper);
          if (width) indices.push(tip ? lower : lower + 1, upper + 1, upper);
        }
        previous = offset;
        tip = !width;
      }
    }
    if (shade) {
      // One column sample per logical blade. The crossed card is a second view of the same area.
      const start = copies * vertices * i;
      const p = (k: number) => world({ x: positions[3 * k]!, y: positions[3 * k + 1]!, z: positions[3 * k + 2]! });
      let x = 0, y = 0, z = 0, projected = 0;
      for (let k = start; k < start + vertices; ++k) {
        const q = p(k);
        x += q.x; y += q.y; z += q.z;
      }
      const first = i * copies * triangles * 3;
      for (let k = first; k < first + triangles * 3; k += 3) {
        const a = p(indices[k]!);
        const b = p(indices[k + 1]!);
        const c = p(indices[k + 2]!);
        projected += Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
      }
      const key = `${Math.floor(x / vertices / shade.cell)},${Math.floor(z / vertices / shade.cell)}`;
      let column = cells.get(key);
      if (!column) cells.set(key, column = []);
      column.push({ i, height: y / vertices, projected });
    }
  }
  if (shade) for (const column of cells.values()) {
    column.sort((a, b) => b.height - a.height);
    let above: number = 0;
    for (let i = 0; i < column.length;) {
      const height = column[i]!.height;
      const remaining = Math.max(0, 1 - above / (shade.cell ** 2));
      while (column[i]?.height === height) {
        const entry = column[i++]!;
        tones[entry.i] = tones[entry.i]! * remaining;
        above += entry.projected;
      }
    }
  }
  const mesh = meshOf(positions, indices, uvs);
  if (tones.length) {
    const size = 3 * vertices * copies;
    mesh.colors = new Array<number>(positions.length);
    for (const [i, tone] of tones.entries()) mesh.colors.fill(tone, i * size, (i + 1) * size);
  }
  return { ...plantForm(mesh), frame, ...(stem && { stem: { ...stem, tip: stem.tip ?? stem.radius,
    leaves: area * unit * unit } }) };
}
