import type {
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Independently located findings from one attempted motion operation. */
export class HumanMotionRefusals extends AutoMovieMotionHumanRefusal {
  public constructor(public readonly findings: readonly HumanMotionRefusals.IFinding[]) {
    const first: HumanMotionRefusals.IFinding | undefined = findings[0];
    if (first === undefined) throw new Error("An action refusal needs a finding");
    super({ ...first.refusal, structural: findings.some(({ refusal }) => refusal.structural === true) });
  }

  public override locate(where: IAutoMovieMotionHumanRefusal.IWhere): HumanMotionRefusals {
    return new HumanMotionRefusals(this.findings.map((finding): HumanMotionRefusals.IFinding =>
      ({ ...finding, refusal: finding.refusal.locate(where) }),
    ));
  }
}

export namespace HumanMotionRefusals {
  /** A refusal with its measured film time and world point when available. */
  export interface IFinding {
    refusal: IAutoMovieMotionHumanRefusal;
    time?: number;
    point?: IAutoMovieVector3;
  }
}
