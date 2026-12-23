import type {
  IAutoMovieBuiltEnvironment, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentRouteGraph, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { routeLink } from "./routeLink";
import { stepCount } from "./stepCount";

// Pascal Editor d1a23f1d packages/core/src/systems/stair/stair-sizing.ts:23-33,
// stair-sizing.test.ts:98-117. Use the author's riser and going limits.
export function buildingStairs(
  builder: IEnvironmentBuilder, entry: string, body: IAutoMovieEnvironmentBuilding, frame: IAutoMovieRigidTransform,
  heights: readonly number[], record: IAutoMovieBuiltEnvironment,
) {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  const world = prepareCompose(frame);
  const { qualify, publish, state } = builder;
  return (body.stairs ?? []).map((stair) => {
    const { id, width, steps, run, headroom } = stair;
    const field = ["entries", entry, "content", "stairs", id];
    const index: number = body.levels.findIndex((l) => l.id === stair.from.level);
    const lower = body.levels[index];
    const upper = body.levels[index + 1];
    if (!lower?.rooms.some((r) => r.id === stair.from.room) || !upper || upper.id !== stair.to.level ||
      !upper.rooms.some((r) => r.id === stair.to.room) || !(width > 0 && (headroom ?? Infinity) > 0) ||
      (headroom !== undefined && headroom > upper.height))
      throw new EnvironmentFault(field, "A stair needs clear landings on neighbouring storeys");
    const y: number = heights[index]!;
    const rise: number = heights[index + 1]! - y;
    const length: number = run.type === "going" ? run.going * stepCount(rise, steps)
      : Math.hypot(run.to.x - run.from.x, run.to.z - run.from.z);
    const count: number = stepCount(rise, steps, length);
    const angle: number = run.type === "going" ? run.heading :
      Math.atan2(run.to.x - run.from.x, run.to.z - run.from.z) * 180 / Math.PI;
    const local = environmentFrame({ ...run.from, y }, angle);
    const base = world(local);
    const point = preparePoint(base);
    const plan = preparePoint(local);
    const key: Path = [entry, "stairs", id];
    const owner = qualify(key);
    const from: string = stair.from.level + "/" + stair.from.room;
    const to: string = stair.to.level + "/" + stair.to.room;
    const ends = (["from", "to"] as const).map((side): IAutoMovieEnvironmentRouteGraph.IPortal => {
      const position = side === "from" ? base.position : point({ x: 0, y: rise, z: length });
      const target = stair[side];
      const spaceId = qualify([entry, target.level, target.room]);
      publish([...key, side], { position, rotation: frame.rotation });
      builder.landings.set(owner + "/" + side, spaceId);
      return { id: owner + "/" + side, spaceId, kind: "stair", frame: { position, rotation: base.rotation },
        width, height: side === "from" ? lower.height : upper.height };
    });
    const full: V[] = footprint(0);
    let first: number = 0;
    if (headroom !== undefined)
      while (first + 1 < count && (first + 1) * rise / count + headroom <= lower.height) ++first;
    return { id: "stairs/" + id, from, to, spaces: { from: ends[0]!.spaceId, to: ends[1]!.spaceId }, full, cut: first ? footprint(length * first / count) : full, emit };

    function footprint(start: number): V[] {
      return [plan({ x: -width / 2, y: 0, z: start }), plan({ x: width / 2, y: 0, z: start }),
        plan({ x: width / 2, y: 0, z: length }), plan({ x: -width / 2, y: 0, z: length })];
    }

    function emit(): void {
      const rows: IEnvironmentState.IPatch[] = [];
      const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
      const elements: string[] = [];
      const finish = body.floor ?? body.finish;
      for (let i = 0; i < count; ++i) {
        const a: number = length * i / count;
        const b: number = length * (i + 1) / count;
        const y: number = rise * (i + 1) / count;
        const name: string = "step" + (i + 1);
        const path: Path = [...key, name];
        const { scene, shapes } = environmentMass(qualify(path), { type: "mass", finish, height: y,
          outline: { type: "rectangle", x: -width / 2, z: a, width, depth: b - a } });
        builder.built(path, base, scene, shapes, finish.material);
        const element = path.slice(1).join("/");
        elements.push(element);
        record.models.push(scene);
        record.elements.push({ id: element, kind: "tread", parent: record.id, model: scene.id, space: from,
          transform: of(base.position, base.rotation) });
        const patch = environmentPatch(owner, owner, { id: name, kind: "floor", height: { kind: "constant", value: y }, material: finish.material,
          polygon: [{ x: -width / 2, y, z: a }, { x: width / 2, y, z: a },
            { x: width / 2, y, z: b }, { x: -width / 2, y, z: b }] }, base, true);
        const height: number = (i < first ? lower!.height : rise + upper!.height) - y;
        rows.push({ ...patch, headroom: height });
        sections.push({ kind: "tread", width, height, surfaceId: patch.support.surfaceId, spaceId: owner,
          availableStart: null, points: [point({ x: 0, y: rise * i / count, z: a }), point({ x: 0, y, z: a }), point({ x: 0, y, z: b })] });
      }
      builder.space(owner, key, rows);
      routeLink(state, owner, ends[0]!, ends[1]!, sections);
      record.connectors.push({ id: "stairs/" + id, kind: "stair", from, to, bidirectional: true, width,
        route: ends.map((p) => p.frame.position), steps: { count, rise: rise / count, run: length / count }, elements });
    }
  });
}
