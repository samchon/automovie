import type { IHumanAction } from "../human-action/IHumanAction";

/** List every prop whose holder or place the parts of an action change or rely on. */
export function custodyProps(parts: readonly IHumanAction.Part[]): string[] {
  const names = parts.flatMap((part): (string | undefined)[] => {
    switch (part.type) {
      case "custodyBend":
      case "custodyCarry":
      case "custodyCradle":
      case "custodyGive":
      case "custodyMove":
      case "custodyPlace":
      case "custodyReceive":
      case "custodyRegrip":
      case "custodyShare":
      case "reachOverHead": return [part.props.prop];
      case "custodyJuggle": return [...part.props.props];
      case "custodyLaunch": return [part.props.prop, part.props.from?.prop];
      case "custodyLoose": return [part.props.prop, part.props.line?.type === "mouth" ? part.props.line.prop : undefined];
      case "custodyPush": return [part.props.carrier];
      case "custodyTransfer": return [part.props.prop, part.props.to.type === "mount" ? part.props.to.entity : undefined];
      case "gripOn": return [part.props.target.entity];
      case "moveHeld": return [part.held.prop];
      case "withdraw": return [part.props.prop, part.props.from.prop];
      case "claim": return part.props.role === "grip" ? [part.props.entity] : [];
      default: return [];
    }
  });
  return [...new Set(names.filter((name) => name !== undefined))];
}
