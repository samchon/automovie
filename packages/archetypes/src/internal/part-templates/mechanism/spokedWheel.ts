import type { IPartSolid } from "./IPartSolid";
import type { ISpokedWheelForm } from "./ISpokedWheelForm";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { barSolid } from "./barSolid";
import { facing } from "./facing";
import { minus } from "./minus";
import { plus } from "./plus";
import { spokeCount } from "./spokeCount";
import { times } from "./times";
import { tubeSolid } from "./tubeSolid";

/**
 * The solids of a wheel that one can look through: a tyre, its rim, a bored hub, and spokes at
 * equal turns between the hub and the rim, the first one upright.
 *
 * The caller states the number of spokes by `spokeCount` among its own counts.
 *
 * @param axis The axis of the model along which the axle lies: `x` for a wheel that rolls ahead.
 * @param wheel Its place, its sizes and what it is made of.
 */
export function spokedWheel(
  axis: "x" | "z",
  wheel: ISpokedWheelForm,
): Readonly<Record<string, IPartSolid>> {
  const { centre, radius, build, materials, weights = {}, colors = {} } = wheel;
  const finish = (of: "tyre" | "rim" | "spoke"): PartFinish => ({
    ...(weights[of] === undefined ? {} : { weight: weights[of] }),
    ...(colors[of] === undefined ? {} : { color: colors[of] }),
  });
  const [x, y, z] = centre;
  const seat: PartMeasure = minus(radius, build.tyre);
  const well: PartMeasure = minus(seat, build.rim);
  const turn = facing(axis === "x" ? "+x" : "+z");
  const ring = (
    of: "tyre" | "rim",
    outer: PartMeasure,
    inner: PartMeasure,
    length: PartMeasure,
  ): IPartSolid => {
    const back: PartMeasure = times(-0.5, length);
    const at: PartPoint = axis === "x" ? [plus(x, back), y, z] : [x, y, plus(z, back)];
    return tubeSolid(materials[of], [outer, inner], length, at, { ...finish(of), turn });
  };
  return {
    tyre: ring("tyre", radius, seat, build.width),
    rim: ring("rim", seat, well, build.width),
    hub: ring("rim", build.hub, build.axle, build.hubLength),
    spoke: {
      ...barSolid(materials.spoke, [build.spoke, 0], [build.hub, 0, 0], [well, 0, 0], finish("spoke")),
      at: centre,
      turn: facing(axis === "x" ? "+x" : "+z", "+y"),
      course: { shape: { type: "circle" }, count: build.spokes, least: spokeCount(build.spokes).least, first: 0 },
    },
  };
}
