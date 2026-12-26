/**
 * How a body stands, whatever person it is.
 *
 * A row gives the flexion, abduction and twist of a joint as shares of the
 * person's own range: 1 is the upper end, -1 the lower end and 0 clinical zero. An
 * absent or `null` axis stays at rest, and an open girdle follows its arm. An upper arm
 * that is `"hanging"` hangs from its shoulder as close to the trunk as the person's
 * measures let it (`hangHumanArm`). A limb without a side stands so on both sides.
 */
export type HumanCaptureStance = Readonly<Partial<Record<
  string,
  readonly [flexion: number | null, abduction?: number | "hanging" | null, twist?: number | null]
>>>;
