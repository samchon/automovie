import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * Where a contact riding an articulation lies at a travel, in its prop's
 * frame: turned about a turning joint's `+Y` through its pivot by the travel
 * in degrees (a hinge, a wheel, a knob, a crank), or slid along a slider's
 * `+X` by it in metres.
 * Parameter joint: The articulation the contact rides.
 * Parameter site: The contact.
 * Returns: The contact's place at an articulation's travel, prop-local metres.
 */
export function prepareHeldDigitContactPosition(
  joint: IAutoMovieAffordance,
  site: IAutoMovieAffordance,
): (travel: number) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = site.frame.translation;
  const pivot: IAutoMovieVector3 = joint.frame.translation;
  // The articulation kinds whose travel is a turn about the frame's `+Y`,
  // degrees; every other moves along `+X`.
  if (
    joint.kind === "hinge" ||
    joint.kind === "wheel" ||
    joint.kind === "knob" ||
    joint.kind === "crank"
  ) {
    const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineQuaternion.rotateVector(joint.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
      );
    const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      rest,
      pivot,
    );
    return (travel: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(turn(travel), lever),
      );
  }
  const slide: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    joint.frame.rotation,
    { x: 1, y: 0, z: 0 },
  );
  return (travel: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      rest,
      AutoMovieEngineVector3.scale(slide, travel),
    );
}
