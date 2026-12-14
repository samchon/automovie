import type {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type { prepareAxis } from "./prepareAxis";

export interface IRoundContact {
  kind: "sphere" | "capsule";
  radius: number;
  axis: ReturnType<typeof prepareAxis>;
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
}
