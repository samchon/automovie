import type { AutoMovieEngineMotionFrame } from "../../motion/AutoMovieEngineMotionFrame";

export interface IEntityBinding<Input> {
  entity: string;
  first?: IEntityBinding<Input>;
  read?: () => AutoMovieEngineMotionFrame.IReader<Input>;
  bind(read: () => AutoMovieEngineMotionFrame.IReader<Input>): void;
}
