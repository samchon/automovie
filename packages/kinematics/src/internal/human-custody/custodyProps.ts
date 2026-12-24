import type { IHumanAction } from "../human-action/IHumanAction";

/** List every prop whose holder or place the parts of an action change or rely on. */
export function custodyProps(parts: readonly IHumanAction.Part[]): string[] {
  const names = parts.flatMap((part): (string | undefined)[] => {
    if (part.type === "custodyBend" || part.type === "custodyCarry" || part.type === "custodyCradle" ||
        part.type === "custodyGive" || part.type === "custodyMove" || part.type === "custodyPlace" ||
        part.type === "custodyReceive" || part.type === "custodyRegrip" || part.type === "custodyShare" ||
        part.type === "reachOverHead") return [part.props.prop];
    if (part.type === "custodyJuggle") return [...part.props.props];
    if (part.type === "custodyLaunch")
      return [part.props.prop, part.props.from?.prop];
    if (part.type === "custodyLoose")
      return [part.props.prop, part.props.line?.type === "mouth" ? part.props.line.prop : undefined];
    if (part.type === "custodyPush") return [part.props.carrier];
    if (part.type === "custodyTransfer")
      return [part.props.prop, part.props.to.type === "mount" ? part.props.to.entity : undefined];
    if (part.type === "gripOn") return [part.props.target.entity];
    if (part.type === "moveHeld") return [part.held.prop];
    if (part.type === "withdraw")
      return [part.props.prop, part.props.from.prop];
    return part.type === "claim" && part.props.role === "grip" ? [part.props.entity] : [];
  });
  return [...new Set(names.filter((name) => name !== undefined))];
}
