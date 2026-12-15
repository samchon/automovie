import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/solver/AutoMovieCoreXpbdBody";

export interface ITrackPhysicalBalanceTargetsRigid {
  bone: string;
  rigid: AutoMovieCoreXpbdBody;
}
