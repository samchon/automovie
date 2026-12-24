import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeStrap,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareShortestArcTurn } from "../rotation/prepareShortestArcTurn";
import { rotateVector } from "../rotation/quaternion";
import {
  add,
  addScaled,
  dot,
  equals,
  normalize,
  subtract,
} from "../vectors/vector3";
import type { IWrapEnd } from "./IWrapEnd";
import type { IWrapSection } from "./IWrapSection";
import type { TellWrap } from "./TellWrap";
import { countBars } from "./countBars";
import { externalRun } from "./externalRun";
import { sampleRun } from "./sampleRun";
import { strapBar } from "./strapBar";
import { strapSize } from "./strapSize";
import { wrapEnd } from "./wrapEnd";
import { wrapSection } from "./wrapSection";

/** Draw a strap round one part in a plane. */
export function strapForms(
  shape: IAutoMovieModelShapeStrap & IAutoMovieModelShapeStrap.IInPlane,
  part: (id: string) => IModelPlacement,
  anchor: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  tell: TellWrap,
): readonly IModelForm[] {
  const { half, gap } = strapSize(shape, tell);
  const count: number = countBars(shape.segments, tell);
  const cut: IWrapSection = wrapSection(shape, part, anchor, {
    margin: half + gap,
    half: "width" in shape ? shape.width / 2 : half,
    flat: "width" in shape,
  });
  const { plane, ring, center } = cut;
  const from: IWrapEnd = wrapEnd(
    cut,
    cut.project(anchor(shape.from).translation),
  );
  const to: IWrapEnd = wrapEnd(cut, cut.project(anchor(shape.to).translation));
  const circuit: boolean = equals(from.point, to.point);
  const toward: IAutoMovieVector3 = cut.direction(shape.toward) ??
    shorterSide();
  // MuJoCo da8449a12f4c src/engine/engine_util_misc.c:85-179,
  // test/engine/engine_util_misc_test.cc:349-410. Use the winding of
  // start -> side -> end to distinguish a long arc from its complement.
  const a: IAutoMovieVector3 = subtract(from.point, center);
  const b: IAutoMovieVector3 = subtract(to.point, center);
  const angle: number = turn(a, toward) + turn(toward, b);
  const sign: number = angle > 0 ? 1 : -1;
  const path: IAutoMovieVector3[] = [from.point];
  const direct: IAutoMovieVector3 | null =
    !circuit && Math.abs(angle - turn(a, b)) < Math.PI ? straightEnd() : null;
  if (direct) path.push(direct);
  else {
    // OpenSim 7e60ab548bd7 OpenSim/Simulation/Wrap/WrapEllipsoid.cpp:535-550,
    // tests/testGeometryPathWrapping.cpp:216-267. Join the two tangencies
    // within one plane. Here its boundary consists of straight hull edges.
    const start: number = sign > 0 ? from.entry : from.exit;
    let end: number = sign > 0 ? to.exit : to.entry;
    if (sign * (end -
      start) < 0 || (circuit &&
      end === start))
      end += sign * ring.length;
    if (from.exterior) path.push(vertex(start));
    for (let i: number = sign > 0 ? Math.floor(start) + 1 : Math.ceil(start) - 1;
      sign * (end - i) > 0; i += sign)
      path.push(vertex(i));
    if (to.exterior && end !== start) path.push(vertex(end));
    if (!to.exterior || !shape.loose) path.push(to.point);
  }
  const points: IAutoMovieVector3[] = sampleRun(path, count);
  if (!direct)
    externalRun(points, path, ring, sign, !!shape.loose, (reason) => tell("missed", "segments", reason, count));
  const model: (p: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint({ position: plane.translation, rotation: plane.rotation });
  const segmentCount: number = points.length - 1;
  const forms: IModelForm[] = new Array<IModelForm>(segmentCount);
  if (!("radius" in shape)) {
    for (let i: number = 0; i < segmentCount; ++i) {
      const way: IAutoMovieVector3 = subtract(points[i + 1]!, points[i]!);
      forms[i] = strapBar(shape, model(points[i]!), model(points[i + 1]!),
        rotateVector(plane.rotation, { x: sign * way.z, y: 0, z: -sign * way.x }));
    }
    return forms;
  }
  const turnUp: (to: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcTurn({ x: 0, y: 1, z: 0 });
  let prevUx: number = Infinity;
  let prevUy: number = Infinity;
  let prevUz: number = Infinity;
  let prevRot: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  let p: IAutoMovieVector3 = model(points[0]!);
  for (let i: number = 0; i < segmentCount; ++i) {
    const q: IAutoMovieVector3 = model(points[i + 1]!);
    const dx: number = q.x - p.x;
    const dy: number = q.y - p.y;
    const dz: number = q.z - p.z;
    const ax: number = dx < 0 ? -dx : dx;
    const ay: number = dy < 0 ? -dy : dy;
    const az: number = dz < 0 ? -dz : dz;
    const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
    const height: number =
      max === 0
        ? 0
        : max > 1e-150 && max < 1e150
          ? Math.sqrt(dx * dx + dy * dy + dz * dz)
          : Math.hypot(dx, dy, dz);
    if (height <= 0) throw new RangeError("A bar needs distinct endpoints");
    const ux: number = dx / height;
    const uy: number = dy / height;
    const uz: number = dz / height;
    if (ux !== prevUx || uy !== prevUy || uz !== prevUz) {
      prevRot = turnUp({ x: ux, y: uy, z: uz });
      prevUx = ux;
      prevUy = uy;
      prevUz = uz;
    }
    forms[i] = primitiveForm(
      { type: "capsule", radius: shape.radius, height },
      {
        translation: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 },
        rotation: { x: prevRot.x, y: prevRot.y, z: prevRot.z, w: prevRot.w },
        scale: { x: 1, y: 1, z: 1 },
      },
    );
    p = q;
  }
  return forms;

  function turn(p: IAutoMovieVector3, q: IAutoMovieVector3): number {
    return atan2Binary64(p.x * q.z - p.z * q.x, dot(p, q));
  }

  /** Between the two ends as seen from the middle of the part, or square to them where they are opposite. */
  function shorterSide(): IAutoMovieVector3 {
    tell(
      "undecided",
      "toward",
      "A strap in a plane needs a direction in it to say on which side it passes. It takes the shorter way.",
    );
    const p: IAutoMovieVector3 = normalize(subtract(from.point, center));
    const q: IAutoMovieVector3 = normalize(subtract(to.point, center));
    const middle: IAutoMovieVector3 = add(p, q);
    return Math.sqrt(dot(middle, middle)) > weldDistance(1)
      ? normalize(middle)
      : { x: p.z, y: 0, z: -p.x };
  }

  function vertex(i: number): IAutoMovieVector3 {
    return ring[(i + ring.length) % ring.length]!;
  }

  // Clip the closed segment against the half-planes. A single contact
  // or a run along one edge is straight and can anchor a free run.
  function straightEnd(): IAutoMovieVector3 | null {
    let low: number = 0;
    let high: number = 1;
    let along: boolean = false;
    for (let i: number = 0; i < ring.length; ++i) {
      const p: IAutoMovieVector3 = ring[i]!;
      const n: IAutoMovieVector3 = cut.normals[i]!;
      const left: number = dot(n, subtract(from.point, p));
      const right: number = dot(n, subtract(to.point, p));
      if (left > 0 && right > 0) {
        low = Infinity;
        break;
      }
      if (left === 0 && right === 0) along = true;
      if (left > 0) low = Math.max(low, left / (left - right));
      if (right > 0) high = Math.min(high, left / (left - right));
      if (low > high) break;
    }
    if (low < high && !along) return null;
    if (!shape.loose || !to.exterior) return to.point;
    if (low > high || high <= 0) {
      tell(
        "missed",
        "loose",
        "The strap touches the part nowhere on this side, so it has no last contact to end at. It is drawn to `to`.",
      );
      return to.point;
    }
    return addScaled(from.point, subtract(to.point, from.point), high);
  }
}
