import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanForceSite,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A pull as the force input's sustained records, one per grip site, spread
 * equally over them and constant over the window; none for no site.
 */
export function humanForceExchangeSustained(props: {
  subject: string;
  sites: readonly IAutoMovieHumanForceSite.Input[];
  direction: IAutoMovieVector3;
  force: number;
  start: number;
  end: number;
}): IAutoMovieMotionHumanForceSustainedInput[] {
  const each: number =
    props.sites.length === 0 ? 0 : props.force / props.sites.length;
  return props.sites.map(
    (
      site: IAutoMovieHumanForceSite.Input,
    ): IAutoMovieMotionHumanForceSustainedInput => ({
      kind: "sustained",
      subject: props.subject,
      at: site,
      start: props.start,
      end: props.end,
      force: {
        type: "constant",
        value: AutoMovieEngineVector3.scale(props.direction, each),
      },
    }),
  );
}
