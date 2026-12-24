import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";

/** The bus's build with the few places that several of its parts share. */
export interface ITransitBusPlan extends AutoMovieArchetypeTransitBus.IBuild {
  /** Half the body's width and half its length. */
  half: number;
  end: number;

  /** Height of the ceiling and of the wheel cutouts' tops over the road. */
  top: number;
  archTop: number;

  /** Station of the rear axle. */
  rear: number;

  /** Half the length of each axle's cutout in the walls. */
  arch: { front: number; rear: number };

  /** The floor's cutout at each axle, in from the body's side. */
  well: { front: number; rear: number };

  /** The two curbside doorways and which way along the bus each pole stands. */
  doorways: readonly { door: "front" | "rear"; z: number; pole: -1 | 1 }[];

  /** The looks of the body, of what is dark on it, of its glazing, its seats, the driver's and its poles. */
  body: { color: string };
  dark: { color: string };
  glass: { color: string; density: number };
  cloth: { color: string };
  driver: { color: string };
  poles: { color: string };
}
