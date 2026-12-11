import type {
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Independent findings about one attempted action with the same film time. */
export class HumanMotionRefusals extends AutoMovieMotionHumanRefusal {
  public constructor(public readonly findings: readonly HumanMotionRefusals.IFinding[]) {
    const first: HumanMotionRefusals.IFinding | undefined = findings[0];
    if (first === undefined) throw new Error("An action refusal needs a finding");
    super({ ...first.refusal, structural: findings.some(({ refusal }) => refusal.structural === true) });
  }

  public override locate(where: IAutoMovieMotionHumanRefusal.IWhere): HumanMotionRefusals {
    return new HumanMotionRefusals(this.findings.map(({ refusal, point }): HumanMotionRefusals.IFinding =>
      ({ refusal: refusal.locate(where), point }),
    ));
  }
}

export namespace HumanMotionRefusals {
  /** A refusal with its own world point, if the law could measure it. */
  export interface IFinding {
    refusal: IAutoMovieMotionHumanRefusal;
    point?: IAutoMovieVector3;
  }
}
