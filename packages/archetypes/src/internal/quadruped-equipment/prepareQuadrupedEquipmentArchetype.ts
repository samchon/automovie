import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { yokeQuadrupedEquipmentBearing } from "./yokeQuadrupedEquipmentBearing";
import { packQuadrupedEquipmentBearing } from "./packQuadrupedEquipmentBearing";
import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";
import { prepareQuadrupedEquipmentPlan } from "./prepareQuadrupedEquipmentPlan";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";

/** Admit and plan complete authored equipment without mutating a builder. */
export function prepareQuadrupedEquipmentArchetype(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius" | "back" | "trunk" | "barrel">,
  params: AutoMovieArchetypeQuadrupedEquipment.IParams,
  archetype: string,
  spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[] = [],
): IQuadrupedEquipmentPlan {
  const plan: IQuadrupedEquipmentPlan = prepareQuadrupedEquipmentPlan(
    archetype,
    spheres,
  );
  if (params.yoke !== undefined) planYoke(plan, rig, params.yoke);
  if (params.pack !== undefined) planPack(plan, rig, params.pack);
  return plan;
}

/**
   * Authored coarse wood/pad color, not a physical material declaration.
   */
const WOOD: string = "#70543b";

/**
   * Metal display color; no friction/restitution is inferred from it.
   */
const METAL: string = "#575851";

/**
   * Plan the beam above the neck/trunk envelope and connect its forward U
   * hitch.
   */
function planYoke(
  plan: IQuadrupedEquipmentPlan,
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius" | "back">,
  yoke: AutoMovieArchetypeQuadrupedEquipment.IYoke,
): void {
  for (const key of ["width", "radius", "neckAt"] as const)
    plan.positive(`yoke.${key}`, yoke[key]);
  plan.nonnegative("yoke.clearance", yoke.clearance);
  plan.admitHook("yoke.hook", yoke.hook);
  plan.positive("rig.neckRadius", rig.neckRadius);
  plan.positive("rig.back", rig.back);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rig.poll,
    rig.neck,
  );
  const length: number = AutoMovieEngineVector3.length(axis);
  plan.positive("rig.neck.length", length);
  if (axis.x !== 0 || axis.z <= 0)
    plan.refuse(
      "rig.neckAxis",
      axis,
      "a rest neck must lie in its +Z-forward sagittal plane",
      "use the actual canonical rest rig",
    );
  plan.atMost("yoke.neckAt", yoke.neckAt, length);
  plan.atMost("yoke.hook.radius", yoke.hook.radius, yoke.radius);
  const minimum: number = 2 * (rig.neckRadius + yoke.radius + yoke.clearance);
  if (yoke.width < minimum)
    plan.refuse(
      "yoke.width",
      yoke.width,
      `beam width must span at least ${minimum} m of neck and clearance`,
      "increase width or reduce the authored beam radius/clearance",
    );
  const az: number = axis.z / length;
  const ay: number = axis.y / length;
  if (yoke.neckAt * az < yoke.radius + yoke.clearance)
    plan.refuse(
      "yoke.neckAt",
      yoke.neckAt,
      "the beam's rear edge would pass behind the neck root",
      "move the beam farther along the actual neck or reduce its radius/clearance",
    );
  const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rig.neck,
    AutoMovieEngineVector3.scale(axis, yoke.neckAt / length),
  );
  const front: number =
    yoke.radius + yoke.hook.opening + 4 * yoke.hook.radius;
  const lift: number =
    (rig.neckRadius + yoke.clearance + Math.abs(ay) * front) / az +
    yoke.radius;
  const centre: IAutoMovieVector3 = {
    ...anchor,
    y: Math.max(anchor.y + lift, rig.back + yoke.radius + yoke.clearance),
  };
  plan.rod(
    "yoke-beam",
    yoke.radius,
    { ...centre, x: centre.x - yoke.width / 2 },
    { ...centre, x: centre.x + yoke.width / 2 },
    WOOD,
    yoke.clearance,
  );
  const hook: IAutoMovieVector3 = {
    ...centre,
    z: centre.z + yoke.radius + yoke.hook.opening / 2 + 2 * yoke.hook.radius,
  };
  plan.rod(
    "yoke-hitch-link",
    yoke.hook.radius,
    centre,
    hook,
    METAL,
    yoke.clearance,
  );
  plan.hook("yoke-hitch", "hitch", hook, yoke.hook, METAL, yoke.clearance);
  yokeQuadrupedEquipmentBearing(plan, rig, yoke, centre, WOOD);
}

/**
   * Fit pads to the side planes; their rails and over-back bridges share those
   * endpoints.
   */
function planPack(
  plan: IQuadrupedEquipmentPlan,
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "neckRadius" | "back" | "trunk" | "barrel">,
  pack: AutoMovieArchetypeQuadrupedEquipment.IPack,
): void {
  for (const key of ["length", "width", "thickness", "railRadius"] as const)
    plan.positive(`pack.${key}`, pack[key]);
  plan.nonnegative("pack.clearance", pack.clearance);
  plan.admitHook("pack.hook", pack.hook);
  plan.positive("rig.barrel.halfWidth", rig.barrel.halfWidth);
  plan.positive("rig.barrel.halfDepth", rig.barrel.halfDepth);
  plan.positive("rig.trunk", rig.trunk);
  plan.positive("rig.back", rig.back);
  plan.positive("rig.neckRadius", rig.neckRadius);
  const middle: number = rig.back - rig.barrel.halfDepth;
  plan.atMost(
    "pack.width",
    pack.width,
    Math.min(2 * rig.barrel.halfDepth, 2 * middle),
  );
  const span: number = Math.min(rig.trunk, 2 * (rig.neck.z - rig.neckRadius));
  plan.atMost("pack.length", pack.length, span - 2 * pack.railRadius);
  plan.atMost("pack.railRadius", pack.railRadius, pack.thickness / 2);
  plan.atMost("pack.hook.radius", pack.hook.radius, pack.railRadius);
  plan.atMost(
    "pack.hook.opening",
    pack.hook.opening,
    pack.length - 4 * pack.hook.radius,
  );
  // The upright pads centred on the axis pass the oval's widest point, its half-width.
  const x: number =
    rig.barrel.halfWidth + pack.clearance + pack.thickness / 2;
  const rail: number = middle + pack.width / 2 + pack.railRadius;
  const minimum: number = rig.back + pack.railRadius + pack.clearance;
  const bridge: number = Math.max(
    plan.bridgeHeight(
      minimum,
      x,
      -pack.length / 2,
      pack.railRadius,
      pack.clearance,
    ),
    plan.bridgeHeight(
      minimum,
      x,
      pack.length / 2,
      pack.railRadius,
      pack.clearance,
    ),
  );
  for (const [side, sign, id] of [
    ["left", 1, "leftLoad"],
    ["right", -1, "rightLoad"],
  ] as const) {
    const at: IAutoMovieVector3 = { x: sign * x, y: middle, z: 0 };
    const size: IAutoMovieVector3 = {
      x: pack.thickness,
      y: pack.width,
      z: pack.length,
    };
    plan.box(`pack-${side}-pad`, size, at, WOOD, pack.clearance);
    plan.rod(
      `pack-${side}-rail`,
      pack.railRadius,
      { x: at.x, y: rail, z: -pack.length / 2 },
      { x: at.x, y: rail, z: pack.length / 2 },
      WOOD,
      pack.clearance,
    );
    packQuadrupedEquipmentBearing(
      plan,
      rig,
      pack,
      side,
      { x: at.x, y: rail, z: 0 },
      WOOD,
    );
    for (const end of [-1, 1] as const)
      if (bridge > rail)
        plan.rod(
          `pack-${side}-post-${end}`,
          pack.railRadius,
          { x: at.x, y: rail, z: (end * pack.length) / 2 },
          { x: at.x, y: bridge, z: (end * pack.length) / 2 },
          WOOD,
          pack.clearance,
        );
    const hook: IAutoMovieVector3 = {
      x: sign * (x + pack.thickness / 2 + pack.hook.radius),
      y: rail,
      z: 0,
    };
    plan.rod(
      `pack-${side}-hook-link`,
      pack.hook.radius,
      { x: at.x, y: rail, z: 0 },
      hook,
      METAL,
      pack.clearance,
    );
    plan.hook(
      `pack-${side}-hook`,
      id,
      hook,
      pack.hook,
      METAL,
      pack.clearance,
    );
  }
  for (const end of [-1, 1] as const)
    plan.rod(
      `pack-bridge-${end}`,
      pack.railRadius,
      { x: -x, y: bridge, z: (end * pack.length) / 2 },
      { x, y: bridge, z: (end * pack.length) / 2 },
      WOOD,
      pack.clearance,
    );
}
