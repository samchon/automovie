import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import type { IParry } from "./IParry";

export function matchingParry(
  strike: IStrikeLocator,
  humans: readonly IHumanAction[],
  locators: readonly IStrikeLocator[],
): IParry | undefined {
  const { row: attack, contact } = strike;
  if (contact === undefined) return undefined;
  let match: IParry | undefined;
  for (const { row, parts } of humans) {
    if (
      row.performer === attack.performer ||
      row.entry > contact ||
      row.interval.end < contact
    )
      continue;
    for (const part of parts) {
      if (part.type !== "reachArm") continue;
      const { side, stages, back } = part.props;
      for (const [index, stage] of stages.entries()) {
        if (stage.type !== "goal") continue;
        const { target, effector } = stage.goal;
        if (target.type !== "against" || target.part !== "wielded" ||
            target.against.performer !== attack.performer || target.against.action !== attack.action ||
            effector.type !== "held" || !effector.axis || effector.along === undefined) continue;
        const leave: string | undefined = stage.end ??
          stages[index +
          1]?.start ??
          back;
        const start: number | undefined = row.instants.find(
          (pin) => pin.name === stage.start,
        )?.filmSecond;
        const end: number | undefined = leave === undefined
          ? row.interval.end
          : row.instants.find((pin) => pin.name === leave)?.filmSecond;
        if (
          start === undefined ||
          end === undefined ||
          start > contact ||
          end < contact
        )
          continue;
        const candidates: readonly IStrikeLocator[] = locators.filter((
          { row: other },
        ) =>
          other.performer === row.performer && other.action === row.action);
        const [locator] = candidates;
        const tool = locator?.tool;
        if (candidates.length !== 1 || !locator || !tool || locator.row.entry !== row.entry ||
            locator.row.interval.end !== row.interval.end || tool.prop === strike.tool?.prop ||
            tool.side !== side || tool.prop !== effector.prop ||
            tool.from !== effector.axis.from || tool.tip !== effector.axis.to) return undefined;
        if (match) return undefined;
        match =
          { locator, attackShare: target.share, parryShare: effector.along };
      }
    }
  }
  return match;
}
