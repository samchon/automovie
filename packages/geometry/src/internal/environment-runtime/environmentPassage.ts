import type {
  IAutoMovieEnvironmentPassage, IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentRouteGraph, IAutoMovieRigidTransform,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { pathValue } from "../path-tree/pathValue";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { slopeBetween } from "../surface-ground/slopeBetween";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { routeLink } from "./routeLink";
import { stepCount } from "./stepCount";

/** Lay a deck or a flight between two landings, as stated where it does not fit them. */
export function environmentPassage(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentPassage,
): void {
  const { width, finish, form } = body;
  const headroom: number | undefined = body.headroom !== undefined && body.headroom <= 0 ? undefined : body.headroom;
  const { state, anchor, qualify } = builder;
  const frame = anchor([id]);
  const from = frame.position;
  const to = anchor(body.to).position;
  const dx: number = to.x - from.x;
  const dz: number = to.z - from.z;
  const run: number = hypotBinary64(dx, dz);
  const rise: number = to.y - from.y;
  if (width <= 0) throw at(["width"], "Expected positive width");
  if (headroom !== body.headroom) builder.report(at(["headroom"], "Expected positive headroom"));
  const ends = at(["to"], "Incompatible end heights or coincident landings");
  // Landing difference or hypot run can overflow to Infinity.
  if (run <= 0 || run === Infinity || Math.abs(rise) === Infinity || (form.type === "stairs" && !rise)) throw ends;
  // A bridge to another height slopes.
  if (form.type === "bridge" && rise) builder.report(ends);
  if (form.type !== "stairs" && form.thickness <= 0) throw at(["form", "thickness"], "Invalid deck thickness");
  if (form.type === "ramp" && form.maximumSlope !== undefined &&
    (form.maximumSlope <= 0 || Math.abs(rise) / run > form.maximumSlope))
    builder.report(at(["form", "maximumSlope"], `Slope ${Math.abs(rise) / run} exceeds the permitted grade`));
  let count: number = 1;
  if (form.type === "stairs") {
    const { count: asked, minimumCount = 1, maximumCount } = form.steps;
    const range = maximumCount !== undefined && asked !== undefined &&
      (asked < minimumCount || asked > maximumCount || !Number.isInteger(asked))
      ? { kind: "range" as const, minimum: minimumCount, maximum: maximumCount, unit: "", whole: true } : undefined;
    count = stepCount(Math.abs(rise), form.steps, run, (reason) => builder.report(
      new EnvironmentFault(["entries", id, "content", "form", "steps", "count"], reason, range)));
  }
  const owner: string = qualify([id]);
  const world = preparePoint(frame);
  const { direction = "both" } = body;
  const onward: IAutoMovieEnvironmentPlanPoint | null = direction === "both" ? null
    : direction === "from-to" ? { x: dx, z: dz } : { x: -dx, z: -dz };
  const patches: IEnvironmentState.IPatch[] = [];
  const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
  const portals = [portal("from"), portal("to")] as const;
  for (let i: number = 0; i < count; ++i) {
    const a: number = run * i / count;
    const b: number = run * (i + 1) / count;
    const start: number = rise * i / count;
    const end: number = rise * (i + 1) / count;
    const y: number = form.type === "stairs" ? Math.max(start, end) : start;
    const bottom: number = form.type === "stairs" ? Math.min(0, rise) : -form.thickness;
    const top: number = form.type === "stairs" ? y : end;
    const name: string = form.type === "stairs" ? `step${i + 1}` : "deck";
    const key: string = qualify([id, name]);
    const { scene, shapes } = environmentMass(key, { type: "mass", finish, height: y - bottom,
      outline: { type: "rectangle", x: -width / 2, z: a, width, depth: b - a } }, top - y);
    builder.built([id, name], { position: world({ x: 0, y: bottom, z: 0 }), rotation: frame.rotation },
      scene, shapes, finish.material);
    const left = { x: -width / 2, y, z: a };
    const right = { x: width / 2, y, z: a };
    const patch = environmentPatch(owner, owner, {
      id: name, kind: top === y ? "floor" : "ramp",
      height: slopeBetween({ x: 0, y, z: a }, { x: 0, y: top, z: b }),
      polygon: [left, right, { ...right, y: top, z: b }, { ...left, y: top, z: b }],
      ...(finish.material ? { material: finish.material } : {}),
    }, frame, true);
    patches.push({ ...patch, ...(headroom === undefined ? {} : { headroom }), ...(onward ? { onward } : {}) });
    const first = world({ x: 0, y: start, z: a });
    const last = world({ x: 0, y: end, z: b });
    const corner = world({ x: 0, y, z: rise > 0 ? a : b });
    sections.push({ kind: form.type === "stairs" ? "tread" : rise ? "grade" : "level",
      width, height: headroom ?? null, availableStart: null, spaceId: owner, surfaceId: patch.support.surfaceId,
      points: form.type === "stairs" ? [first, corner, last] : [first, last] });
  }
  builder.space(owner, [id], patches);
  routeLink(state, owner, portals[0], portals[1], sections, direction);

  function portal(side: "from" | "to"): IAutoMovieEnvironmentRouteGraph.IPortal {
    const path = body[side];
    const land: IAutoMovieRigidTransform = anchor(path);
    const key: string = qualify(path);
    const opening = pathValue(state.fixtures, path);
    const check = body.fit ? body.fit.includes(side) : opening?.kind === "opening";
    if (check) builder.attempt(["entries", id, "content", side], () => {
      if (opening?.kind !== "opening") throw at([side], "Expected a passage opening");
      const across = rotateVector(land.rotation, { x: 1, y: 0, z: 0 });
      const deviation: number = Math.abs(dx * across.x + dz * across.z);
      if (deviation > placeWeldDistance([from, to]))
        builder.report(at([side], `${asinBinary64(Math.min(1, deviation / run)) * 180 / Math.PI} degrees off square`));
      const left = anchor([...path, "clear", "left"]).position;
      const right = anchor([...path, "clear", "right"]).position;
      const head = anchor([...path, "clear", "head"]).position;
      const span: number = hypotBinary64(right.x - left.x, right.z - left.z);
      if (span + placeWeldDistance([left, right]) < width)
        builder.report(at(["width"], "Passage exceeds the " + side + " opening width"));
      if (head.y - land.position.y < (headroom ?? 0))
        builder.report(at(["headroom"], "Passage exceeds the " + side + " opening height"));
    });
    return { id: owner + "/" + side, spaceId: builder.landings.get(key) ?? owner,
      kind: "landing", frame: { ...frame, position: land.position }, width, height: headroom ?? null };
  }

  function at(path: string[], message: string): EnvironmentFault {
    return new EnvironmentFault(["entries", id, "content", ...path], message);
  }
}
