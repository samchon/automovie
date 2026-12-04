import type { IAutoMovieMotionFixture } from "@automovie/interface";
import { admitFixtureRange } from "../fixtureAdmission";
import type { AutoMovieMotionFixture } from "../../../entity/AutoMovieMotionFixture";
import { swing } from "./swing";

/**
 * Sway a loaded hammock about its fixed anchor line without pumping.
 *
 * Rig the loaded cradle as a revolute link with both rope attachments on
 * its axis, and give the perpendicular distance to the occupied centre of
 * mass as `length`. The small-angle sway keeps both attachments fixed and
 * holds the first and last turning angles outside the authored span.
 *
 * @param props The installed cradle and its release angle and clock.
 * @returns The sway with `turn` cues in film seconds or a fixture refusal.
 * @see {@link swing} for the pendulum's clock and angle reader.
 * @see {@link https://github.com/google-deepmind/dm_control/blob/9a220fc061bdd180eaf318b02b2b27afeeebbab1/dm_control/suite/pendulum.xml#L16-L20 | dm_control's gravity-loaded hinge, Apache-2.0}
 */
export function hammock<Link extends string>(
  props: AutoMovieMotionFixture.IHammock<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const refusal: IAutoMovieMotionFixture.IFailure | null =
    admitFixtureRange(
      "start",
      props.start,
      -15,
      15,
      "degrees",
      props.start >= -15 && props.start <= 15,
    ) ??
    admitFixtureRange(
      "halves",
      props.halves,
      0,
      null,
      "",
      Number.isSafeInteger(props.halves) && props.halves >= 0,
    );
  return refusal ?? swing({ ...props, pumps: 0, increment: 0 });
}
