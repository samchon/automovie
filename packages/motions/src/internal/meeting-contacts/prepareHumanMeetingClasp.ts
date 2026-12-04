import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";
import { HumanClasp } from "../../authoring/internal/HumanClasp";

/** Fit both entered palms and return the requesting hand's clasp. */
export function prepareHumanMeetingClasp(
  props: IAutoMovieMotionHumanMeeting.IClasp,
): IAutoMovieMotionHumanMeeting.IClasped {
  const { side, point, amplitude, hands: [hand, partner] }:
    IAutoMovieMotionHumanMeeting.IClasp = props;
  const mine: HumanClasp.IHand = {
    ...hand,
    offered: HumanClasp.open(hand.body, side),
  };
  const theirs: HumanClasp.IHand = {
    ...partner,
    offered: HumanClasp.open(partner.body, side),
  };
  const choice: HumanClasp.IChoice = HumanClasp.prepareChoose(
    side,
    mine,
    theirs,
  )(point, amplitude);
  const { wrist, reference, turn } = choice.mine;
  return {
    wrist,
    reference,
    turn,
    clearance: choice.clearance,
    offered: mine.offered,
    fingers: props.close
      ? HumanClasp.prepareClose(side, mine, theirs)(choice)
      : mine.offered,
  };
}
