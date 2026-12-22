import type { IHumanAction } from "../human-action/IHumanAction";
import { namedEntities } from "./namedEntities";

/** Operations that can name a prop to look at, reach, avoid, stand on or keep holding, and never move it. */
const LEAVES: ReadonlySet<IHumanAction.Part["type"]> = new Set<IHumanAction.Part["type"]>([
  "aim", "climb", "contact", "cue", "custodyCarry", "custodyTool", "expression", "handBack", "keepClear", "kneel",
  "lieDown", "lieOn", "lookAt", "lookTilt", "offerLimb", "pressSites", "reachArm", "reachBoth", "reachFace",
  "reachLeg", "reachPoint", "ride", "scoot", "speak", "stand", "standUp", "stayBetween", "stepClimb", "stepLocomote",
  "stepOver", "support", "travel", "trunkCrouch", "trunkHead", "trunkLean", "trunkTurn",
]);

/**
 * What an operation changes of a prop: its place, or only its joints.
 *
 * An operation that names the prop and is not known to leave it alone moves it,
 * so a new operation can make a place unknown but never wrong.
 */
export function movesProp(part: IHumanAction.Part, prop: string): "place" | "joints" | undefined {
  if (LEAVES.has(part.type)) return undefined;
  if (part.type === "gripOn") return part.props.take !== false && part.props.target.entity === prop ? "place" : undefined;
  if (part.type === "custodyPlace") return part.props.prop === prop ? "place" : undefined;
  // Without a prop it lets go of whatever the hands hold.
  if (part.type === "custodyLaunch" && part.props.prop === undefined) return "place";
  if (part.type === "withdraw" && part.props.prop !== prop && part.props.from.prop === prop) return "joints";
  if (!namedEntities(part, new Set([prop])).size) return undefined;
  return part.type === "drive" || part.type === "gripDrive" || part.type === "gripDriveTool" ||
    part.type === "handDriveHeld" || part.type === "handFasten" || part.type === "handSeparatingZip" ||
    part.type === "custodyBend" || part.type === "typing" ? "joints" : "place";
}
