import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeOvalBall } from "../../sport/AutoMovieArchetypeOvalBall";

import { AutoMovieArchetypePuck } from "../../sport/AutoMovieArchetypePuck";

import { AutoMovieArchetypeSphericalBall } from "../../sport/AutoMovieArchetypeSphericalBall";

import { AutoMovieArchetypeBall } from "../../sport/AutoMovieArchetypeBall";

/** Reads a saved ball recipe using its canonical producer. */
export function createBallArchetype(
  params: AutoMovieArchetypeBall.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBall.Affordance,
  AutoMovieArchetypeBall.Dimension
> {
  const kind: AutoMovieArchetypeBall.Kind = params.kind;

  // The stored input can carry any former choice. The selected draw admits only its own profile.
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeBall.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeBall.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeBall.Affordance,
          AutoMovieArchetypeBall.Dimension
        >
      >
    >
  > = {
    football: { build: AutoMovieArchetypeSphericalBall.create },
    futsal: { build: AutoMovieArchetypeSphericalBall.create },
    basketball: { build: AutoMovieArchetypeSphericalBall.create },
    volleyball: { build: AutoMovieArchetypeSphericalBall.create },
    handball: { build: AutoMovieArchetypeSphericalBall.create },
    tennis: { build: AutoMovieArchetypeSphericalBall.create },
    tableTennis: { build: AutoMovieArchetypeSphericalBall.create },
    padel: { build: AutoMovieArchetypeSphericalBall.create },
    squash: { build: AutoMovieArchetypeSphericalBall.create },
    baseball: { build: AutoMovieArchetypeSphericalBall.create },
    softball: { build: AutoMovieArchetypeSphericalBall.create },
    golf: { build: AutoMovieArchetypeSphericalBall.create },
    cricket: { build: AutoMovieArchetypeSphericalBall.create },
    bowling: { build: AutoMovieArchetypeSphericalBall.create },
    pool: { build: AutoMovieArchetypeSphericalBall.create },
    rugby: { build: AutoMovieArchetypeOvalBall.create },
    americanFootball: { build: AutoMovieArchetypeOvalBall.create },
    fieldHockey: { build: AutoMovieArchetypeSphericalBall.create },
    lacrosse: { build: AutoMovieArchetypeSphericalBall.create },
    puck: { build: AutoMovieArchetypePuck.create },
  };
  return variants[kind].build(params, seed);
}
