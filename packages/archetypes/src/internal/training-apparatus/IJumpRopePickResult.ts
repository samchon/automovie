import type { JumpRopeFigures } from "./JumpRopeFigures";

export interface IJumpRopePickResult<Name extends string> {
  name: Name | undefined;
  figures: JumpRopeFigures;
}
