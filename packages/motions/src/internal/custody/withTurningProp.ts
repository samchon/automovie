import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/** Read the prop from the hand turning it while planning the incoming grip. */
export function withTurningProp(
  context: IAutoMovieMotionHumanActionContext,
  turn: IAutoMovieMotionHumanPreparedPart,
  prop: string,
  end: number,
): IAutoMovieMotionHumanActionContext {
  const under: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [turn]);
  const held: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context, { type: "held", prop },
  )(prepareHumanBeneath(under, end)).at;
  const before: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const frame: IAutoMovieMotionHumanPropReader["frame"] =
    (t: number): IAutoMovieRigidTransform => held(t - context.offset);
  const reader: IAutoMovieMotionHumanPropReader = {
    ...before,
    frame,
    restsThrough: (): boolean => false,
    ...(before.snapshot === undefined ? {} : {
      snapshot: (t: number): IAutoMovieMotionHumanPropReader.ISnapshot => ({
        ...before.snapshot!(t),
        frame: frame(t),
      }),
    }),
    ...(before.prepareSite === undefined ? {} : {
      prepareSite(site: string): (t: number) => IAutoMovieRigidTransform {
        const read: (t: number) => IAutoMovieRigidTransform = before.prepareSite!(site);
        return (t: number): IAutoMovieRigidTransform =>
          AutoMovieEngineRigidTransform.prepareCompose(frame(t))(
            AutoMovieEngineRigidTransform.prepareRelative(before.frame(t))(read(t)),
          );
      },
    }),
    ...(before.prepareSites === undefined ? {} : {
      prepareSites(
        sites: readonly string[],
      ): (t: number) => readonly IAutoMovieRigidTransform[] {
        const read: (t: number) => readonly IAutoMovieRigidTransform[] =
          before.prepareSites!(sites);
        return (t: number): readonly IAutoMovieRigidTransform[] => {
          const into = AutoMovieEngineRigidTransform.prepareCompose(frame(t));
          const out = AutoMovieEngineRigidTransform.prepareRelative(before.frame(t));
          return read(t).map((site: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
            into(out(site)),
          );
        };
      },
    }),
  };
  return {
    ...under,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === prop ? reader : context.prop(subject),
  };
}
