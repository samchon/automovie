import { AutoMovieEngineMotionRotorcraft } from "@automovie/engine";
import type { AutoMovieMotionRotorcraft } from "../../../entity/AutoMovieMotionRotorcraft";
import { bind } from "./bind";

/**
 * Stage a single-rotor helicopter's authored autorotation descent.
 *
 * The body and rotor share the `entry`, `flare`, `cushion` and `touchdown`
 * seconds. The rotor starts at its rig rest angle and accumulates signed
 * blade travel through the descent. The final pose holds after touchdown.
 *
 * @param props The rig, blade link and film-clock descent keys.
 * @returns The entity plan or the typed blade-binding or descent refusal.
 * @see {@link AutoMovieEngineMotionRotorcraft.autorotate} for trajectory and rotor admission.
 * @see {@link https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch11.pdf#page=4 | FAA Helicopter Flying Handbook, chapter 11}
 */
export function autorotate<Link extends string>(
  props: AutoMovieMotionRotorcraft.IAutorotation<Link>,
): AutoMovieMotionRotorcraft.IResult<Link> | AutoMovieMotionRotorcraft.IBindingRefusal {
  const { entity, rotor, descent }: AutoMovieMotionRotorcraft.IAutorotation<Link> = props;
  const joint = entity.rig.bones.find(({ bone }) => bone === rotor)?.joint;
  if (
    joint?.type !== "continuous" ||
    joint.coupling !== undefined ||
    joint.interlock !== undefined
  )
    return {
      success: false,
      type: "rotorBinding",
      axis: "rotor",
      value: rotor,
      feasible: null,
      reason: "The blade channel requires an independent continuous joint.",
      fix: "Name a free continuous rotor joint with its axis along body +Y.",
    };
  const prepared = AutoMovieEngineMotionRotorcraft.autorotate(descent);
  return prepared.success
    ? bind(entity, 0, prepared.value, [rotor])
    : prepared;
}
