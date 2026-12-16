/** Coverage of one native control on the selected master. */
export type IHumanNativeEditCoverage =
  | IHumanExactEdit
  | IHumanApproximateEdit
  | IHumanUnsupportedEdit;

/** Closed-form bind or material scale, before surface sampling. */
interface IHumanExactEdit {
  readonly type: "exact";
}

/** Sampled caliper agreement on the synthetic reference rings, in mm. */
interface IHumanApproximateEdit {
  readonly type: "approximated";
  readonly referenceCaliperLimitMm: number;
}

interface IHumanUnsupportedEdit {
  readonly type: "unsupported";
  readonly reason: string;
  readonly recommendation: "full construction";
}
