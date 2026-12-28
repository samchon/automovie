import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IFlexingRod } from "./IFlexingRod";
import type { IStandingBodies } from "./IStandingBodies";
import { PART_FRAMES } from "./PART_FRAMES";
import { roundRod } from "./roundRod";

/**
 * A round rod along `+Y` that bends, as a chain of straight links of one length.
 *
 * The highest link stays with the body that holds the rod. Each hinge lies at the upper end
 * of the link that it turns about `+X`, so that equal positive turns bow the rod toward `+Z`
 * between its ends.
 *
 * @returns The bodies and joints of the chain, and the solid of its highest link for the body
 *   `on`. The lowest link is the body `<name>Link1`, or `on` where there is one link.
 */
export function flexingRod(input: IFlexingRod): {
  readonly held: IStandingBodies.Solid;
  readonly bodies: Readonly<Record<string, IStandingBodies.IBody>>;
  readonly joints: Readonly<Record<string, IStandingBodies.IJoint>>;
} {
  const { name, on, foot, top, end = top, links, turn, radius, matter } = input;
  const step: IStandingBodies.Measure = M.times(1 / links, M.less(top, foot));
  const height = (k: number): IStandingBodies.Measure => M.plus(foot, M.times(k, step));
  const link = (k: number): string => (k === links ? on : `${name}Link${k}`);
  const rod = (
    from: IStandingBodies.Measure,
    to: IStandingBodies.Measure,
  ): IStandingBodies.IWeighed => ({
    ...matter,
    shape: roundRod(M.less(to, from), radius),
    at: [0, from, 0],
  });
  const lower: readonly number[] = Array.from({ length: links - 1 }, (_, k) => k + 1);
  const most: IStandingBodies.Measure = M.over(turn, links);
  return {
    held: rod(height(links - 1), end),
    bodies: Object.fromEntries(
      lower.map((k) => [link(k), { solids: { rod: rod(height(k - 1), height(k)) } }]),
    ),
    joints: Object.fromEntries(
      lower.map((k): [string, IStandingBodies.IJoint] => [
        `${name}${k}`,
        {
          type: "hinge",
          parent: link(k + 1),
          child: link(k),
          at: [0, height(k), 0],
          turn: PART_FRAMES.Y_TO_POS_X,
          range: [M.times(-1, most), most],
        },
      ]),
    ),
  };
}
