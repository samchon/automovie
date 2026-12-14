import type { AutoMovieCoreMotionFrame } from "../../motion/AutoMovieCoreMotionFrame";

export interface IEntityBinding<Input> {
  entity: string;
  first?: IEntityBinding<Input>;
  read?: () => AutoMovieCoreMotionFrame.IReader<Input>;
  bind(read: () => AutoMovieCoreMotionFrame.IReader<Input>): void;
}
