import type { IHumanRestAngle } from "./IHumanRestAngle";

/** What the clinical angles of a joint read at rest. An absent axis rises with its turn from 0. */
export interface IHumanRestAngles {
  /** Of flexion. */
  flexion?: IHumanRestAngle;

  /** Of abduction. */
  abduction?: IHumanRestAngle;

  /** Of the twist. */
  twist?: IHumanRestAngle;
}
