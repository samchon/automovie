import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";
import type { FrameTarget } from "./FrameTarget";
import type { IEntityBinding } from "./IEntityBinding";
import type { IFramePlan } from "./IFramePlan";
import { captureBinding } from "./captureBinding";
import { compileFrame } from "./compileFrame";

/** Resolve each authored entity once, in the order it occurs in the shape. */
export function prepareFrame<Input>(
  scope: AutoMovieCoreMotionFrame.IScope<Input>,
  shape: FrameTarget,
): IFramePlan<Input> {
  const requests: IEntityBinding<Input>[] = [];
  const plan = compileFrame<Input>(scope.actor, shape, (request) => {
    requests.push(request);
  });
  const sorted = requests
    .slice()
    .sort((a, b) => (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0));
  let first: IEntityBinding<Input> | undefined;
  for (const request of sorted) {
    if (first?.entity !== request.entity) first = request;
    else request.first = first;
  }
  for (const request of requests) {
    const entity = request.entity;
    const read =
      request.first === undefined
        ? (request.read = captureBinding(() => scope.reader(entity)))
        : request.first.read!;
    request.bind(read);
  }
  return plan;
}
