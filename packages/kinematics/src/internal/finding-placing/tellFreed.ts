import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { freedAt } from "./freedAt";
import { stagingFinding } from "./stagingFinding";

/**
 * Tell which matter keeps its shape although its body has come free of everything that carried it.
 *
 * While something carries a body, the matter on it goes along and its shape is that of its asset. Behind that it would
 * drop, fold or fly, which only a simulation shows. Matter that a link holds follows that link, so it is not among them.
 *
 * @param members Loose parts that nobody simulates.
 */
export function tellFreed(
  timed: ITimed,
  members: readonly ILooseRequest.IMember[],
): readonly IPasses.IFinding[] {
  return members.flatMap(({ part }): readonly IPasses.IFinding[] => {
    const second: number | null = freedAt(timed, part);
    if (second === null) return [];
    const { id } = timed.staging.bodies[part.body]!.rig.rig.loose![part.loose!]!;
    return [stagingFinding({
      kind: "uncalculated",
      severity: "warning",
      segments: ["bodies", part.body, "simulates"],
      value: id,
      expected: "A simulation of matter that nothing carries",
      reason: `From ${second} s on nothing carries this body any more, and nothing holds "${id}" either. It goes along in the shape of its asset, as if it were stiff.`,
      fix: `Name "${id}" in \`simulates\` of the body where its softness is seen.`,
    })];
  });
}
