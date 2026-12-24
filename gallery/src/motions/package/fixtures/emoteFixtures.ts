import { AutoMovieMotionHumanEmote as Emote, AutoMovieMotionHumanRest as Rest } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, work, world } = MotionFixture;

/** One staging of each feeling shown with the whole body, and of each stance of the arms. */
export function emoteFixtures(): readonly MotionFixture[] {
  return [
    work({ play: act("victoryCelebrate", Emote.VICTORIES.standing) }),
    work({ play: act("jumpForJoy", Emote.JUMPS_FOR_JOY.glad) }),
    work({ play: act("angryTantrum", { ...Emote.ANGRY_TANTRUMS.stamping, stompFoot: "right" }) }),
    work({ play: act("welcomeOpenArms", {
      ...Emote.WELCOMES.guest, body: { ...Emote.WELCOMES.guest.body, gaze: { target: world(0, 1.6, 2.5), recruit: "head" } },
    }) }),
    work({ play: act("bashfulShy", { ...Emote.BASHFULS.coy, toe: { ...Emote.BASHFULS.coy.toe, side: "right" } }) }),
    work({ play: act("embarrassedCover", Emote.EMBARRASSED_COVERS.blushing) }),
    acting(act("crossedArms", { ...Rest.CROSSED_ARMS.defensive, topArm: "right" })),
    acting(act("handsOnHips", Rest.HANDS_ON_HIPS.assertive)),
    acting(act("boastAkimbo", Rest.BOAST_AKIMBO)),
    acting(act("handsBehindBack", { ...Rest.HANDS_BEHIND_BACK.promenade, outer: "right" })),
    acting(act("claspedHandsFront", { ...Rest.CLASPED_HANDS_FRONT.formal, over: "right" })),
  ];
}
