import type { IAutoMovieMotionFixture } from "@automovie/interface";

import type { IFixtureFinding } from "./IFixtureFinding";
import { admitFixtureJoint } from "./admitFixtureJoint";

export function admitFixturePrismaticJoint<Link extends string>(
  entity: IAutoMovieMotionFixture.IConveyorProps<Link>["entity"],
  link: Link,
  axis: string,
): IFixtureFinding | null {
  return admitFixtureJoint(entity, link, axis, ["prismatic"]);
}
