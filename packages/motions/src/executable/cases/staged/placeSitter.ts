import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieHumanInput, IAutoMovieRig, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { assure } from "../../../internal/test/staging/assure";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { SIDES } from "../../../internal/whole-body/SIDES";

/**
 * A person of the measured population who sits upright with hanging arms, the shanks upright and
 * the soles on one level.
 *
 * @param props.on Where the region that bears a sitting body rests.
 * @param props.sole Height of what bears the soles, 0 when absent.
 * @param props.ahead Degrees by which the shanks lean so that the soles stand ahead of the knees, 0 when absent.
 * @param props.facing Degrees by which the person is turned about the vertical.
 * @param props.values Coordinates that differ from it, such as a hand on a wheel.
 */
export function placeSitter(props: Pick<Parameters<typeof placePerson>[0], "id" | "person" | "facing" | "values"> & {
  readonly on: IAutoMovieVector3;
  readonly sole?: number;
  readonly ahead?: number;
}): IPlacedModel {
  const { id, person, on, sole = 0, ahead = 0, facing = 0, values = [] } = props;
  const placed: IPlacedModel = placePerson({ id, person, at: ORIGIN });
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const read = compiler.model.product(placed.declaration as IAutoMovieHumanInput, { type: "rig" });
  compiler.close();
  assure(read.success, JSON.stringify(read));
  const rig: Omit<IAutoMovieRig, "location"> = read.value;
  const seat = rig.sites?.find((site) => site.id === "seat")?.on;
  const heel = rig.ends?.find((end) => end.id === "leftHeel")?.rest.position;
  const [hip, knee, ankle] = ["leftUpperLeg", "leftLowerLeg", "leftFoot"].map((joint) => rig.joints?.find((one) => one.id === joint)?.frame.position);
  assure(seat?.type === "link" && heel !== undefined && hip !== undefined && knee !== undefined && ankle !== undefined, `${person} cannot sit`);
  const under: IAutoMovieVector3 = seat.frame.position;
  const thigh: number = Math.hypot(knee.x, knee.y, knee.z);
  // The joint of the hip and the heel at rest are both stated in the hips.
  const lean: number = (ahead * Math.PI) / 180;
  const shank: number = hip.y - heel.y - thigh + ankle.y * (1 - Math.cos(lean)) - ankle.z * Math.sin(lean);
  /** Metres from the joint of the hip up to the knee. */
  const rises: number = sole + shank - (on.y - under.y + hip.y);
  assure(Math.abs(rises) < thigh, `the feet of ${person} do not come to ${sole} m from a seat at ${on.y} m`);
  const flexion: number = (Math.acos(-rises / thigh) * 180) / Math.PI;
  const bent: readonly IAutoMovieStagingValue[] = SIDES.flatMap((side) => [
    // The feet turn back by the lean of the shanks, so the soles are level.
    { of: `${side}UpperLeg`, axis: "flexion", value: flexion }, { of: `${side}LowerLeg`, axis: "flexion", value: flexion - ahead }, { of: `${side}Foot`, axis: "flexion", value: -ahead },
  ]);
  const place = AutoMovieGeometryRigidTransform.prepareCompose({ position: on, rotation: turnedBy("y", facing) })({
    position: { x: -under.x, y: -under.y, z: -under.z }, rotation: turnedBy("y", 0),
  });
  return { ...placed, height: on.y - under.y, body: { ...placed.body, start: { in: { type: "world" }, place, values: [...bent, ...values] } } };
}
