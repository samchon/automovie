import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The way down from standing onto the hands and the knees, or onto the hands
 * and the feet of a bear crawl, as the supports take the body one after
 * another.
 *
 * Each foot rolls onto its toes where it stood (`crawlFeet.prepareRoll`), into the
 * tucked foot the crawl kneels on, so no sole contact slides and no toe sinks.
 * Until a second support bears, the feet alone carry the body: the body first
 * sits down onto its knees with the trunk upright, the hips as far back as the
 * knee's sitting flexion lets (`kneelKeys.SIT`) and the knees still land, and
 * with the balance option (`IAutoMovieMotionHumanBalance`, off by default) no
 * further back than keeps the centre of mass over the feet
 * (`humanBalanceShift`). With the knees down, the feet and the knees bear, so
 * the trunk leans until the palms reach their places, the shoulders as far from
 * the wrists as the crawl holds them, with the hips as far back as keeps the
 * centre of mass behind the knees, or behind the feet's toes when a bear crawl
 * holds its knees over the floor and the feet alone bear until the hands land.
 * With the hands down the hips come forward over the knees into the crawl. A
 * bear crawl comes down the same way, as it is cued from all fours, its knees
 * stopping where it holds them over the floor. The knees and the hands land
 * side by side, the symmetric stance the crawl's first steps leave from.
 *
 * Between these states the joints and the trunk's lean are carried in joint
 * space and the hips by how far back they sit, each stretch on its own
 * minimum-jerk progress, so each support lands at rest. The sit takes the time
 * it is given and the other stretches go at its pace, each in proportion to how
 * far the limbs' joints travel over it.
 */
/**
 * The way down built.
 */
export interface ICrawlDescentInput {
  /**
   * The posture over a base at a second before the way down ends.
   */
  write(
    base: IAutoMovieMotionHumanPosture,
    t: number,
    weight?: number,
  ): IAutoMovieMotionHumanPosture;

  /**
   * The second the knees land, or come to where a bear crawl holds them over
   * the floor.
   */
  kneesTime: number;

  /**
   * The second the hands land.
   */
  handsTime: number;

  /**
   * The end of the way down in action seconds.
   */
  end: number;
}
