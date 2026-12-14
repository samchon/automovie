import type { IAutoMovieMotionError } from "@automovie/interface";

import { HUMAN_MOTION_ABORT } from "./HUMAN_MOTION_ABORT";
import type { HumanMotionAbort } from "./HumanMotionAbort";
import type { IHumanMotionAbortFinding } from "./IHumanMotionAbortFinding";
import type { IHumanMotionAbortPlace } from "./IHumanMotionAbortPlace";
import type { IHumanMotionAbortProps } from "./IHumanMotionAbortProps";
import { formatHumanRefusal } from "./formatHumanRefusal";
import { toHumanMotionError } from "./toHumanMotionError";

/** Carry a finding to its preparation, with an Error for structural corruption. */
export function createHumanMotionAbort(
  props: IHumanMotionAbortProps,
): HumanMotionAbort {
  return build(props, undefined);
}

/** Preserve each independent finding while leaving an incomplete stage. */
function createHumanMotionAborts(
  findings: readonly IHumanMotionAbortFinding[],
): HumanMotionAbort {
  const first: IHumanMotionAbortFinding | undefined = findings[0];
  if (first === undefined)
    throw new Error("An incomplete motion stage needs a finding.");
  return build(
    {
      ...first.refusal,
      structural: findings.some(({ refusal }) => refusal.structural),
    },
    findings,
  );
}

function build(
  props: IHumanMotionAbortProps,
  findings: readonly IHumanMotionAbortFinding[] | undefined,
): HumanMotionAbort {
  const finding: IAutoMovieMotionError = toHumanMotionError(props);
  const structural: boolean = props.structural === true;
  const abort: HumanMotionAbort = {
    ...finding,
    [HUMAN_MOTION_ABORT]: true,
    structural,
    ...(findings === undefined ? {} : { findings }),
    name: "HumanRefusal",
    get message(): string {
      return formatHumanRefusal(finding);
    },
    toString(): string {
      return `${this.name}: ${this.message}`;
    },
    locate(where: IHumanMotionAbortPlace): HumanMotionAbort {
      if (findings !== undefined)
        return createHumanMotionAborts(
          findings.map((item) => ({
            ...item,
            refusal: item.refusal.locate(where),
          })),
        );
      const performer: string = finding.performer || where.performer;
      const act: string = finding.act || where.act;
      const instance: number = finding.instance || where.instance;
      return performer === finding.performer &&
        act === finding.act &&
        instance === finding.instance
        ? this
        : createHumanMotionAbort({ ...props, performer, act, instance });
    },
  };
  return structural
    ? Object.assign(new Error(abort.message, { cause: finding }), abort)
    : abort;
}
