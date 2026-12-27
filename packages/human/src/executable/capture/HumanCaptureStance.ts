/**
 * How a body stands, whatever person it is.
 *
 * A row gives the flexion, abduction and twist of a joint as shares of the
 * person's own range: 1 is the upper end, -1 the lower end and 0 clinical zero. An
 * absent or `null` axis stays at rest, and an open girdle follows its arm. A joint
 * that is `"relaxed"` stands as the measures of the person let it (`IHumanCaptureStand`).
 * A limb without a side stands so on both sides.
 */
export type HumanCaptureStance = Readonly<Partial<Record<
  string,
  readonly [flexion: number | null, abduction?: number | "relaxed" | null, twist?: number | null]
>>>;
