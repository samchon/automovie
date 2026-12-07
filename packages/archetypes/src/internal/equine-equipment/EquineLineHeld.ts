import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/*
 * A lead laid from the halter to a held point away from the head: the lunge
 * line paid out to the handler at the circle's centre, or the lead tied to a
 * ring.
 *
 * The lead is the equid's own line (`EquineSaddle.lead`): a span from its held
 * run to the halter. Each sample moves the held run's contact to the given
 * world point and re-lays the span through the model's own span owner
 * (`AutoMovieArchetype.reposed`), so the line runs straight from that point to
 * the halter and its held run lies along it. The line's drawn length is the
 * distance between them; a point farther from the halter than the line's length
 * is refused, as a line cannot stretch.
 */
/**
 * The world point the line's held run is at, at a film second, given the
 * equid's sample there before the line is laid.
 */
export type EquineLineHeld<Id extends string, D extends string> = (
  seconds: number,
  sample: AutoMovieArchetypeRide.ISample<Id, D>,
) => IAutoMovieVector3;
