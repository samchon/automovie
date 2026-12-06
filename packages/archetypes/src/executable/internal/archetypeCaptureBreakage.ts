import { AutoMovieEngineAir, AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieProjectileState } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeAssembly } from "../../core/AutoMovieArchetypeAssembly";
import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeDrinkware } from "../../props/AutoMovieArchetypeDrinkware";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";

/**
 * An empty beer bottle's declared break, followed briefly in free flight. The
 * producer declares its whole body as one fragment; this subject invents no
 * shard pattern. Remainder dynamics and impacts are not part of that fracture
 * API.
 *
 * @returns One subject with an authored 1 s fracture instant and a 0.35 s
 *   flight window.
 * @throws {RangeError} If the empty bottle exposes no declared 40 J break.
 */
export function archetypeCaptureBreakage(): Readonly<
  Record<string, IArchetypeCaptureSubject>
> {
  const bottle: ReturnType<typeof AutoMovieArchetypeDrinkware.create> =
    AutoMovieArchetypeDrinkware.create({
      kind: "beerBottle",
      fill: 0,
    });
  const broken: AutoMovieArchetypeFracture.IPieces<
    AutoMovieArchetypeDrinkware.Affordance,
    AutoMovieArchetypeDrinkware.Dimension
  > | null = bottle.broken({ energy: 40, momentum: { x: 0.2, y: 0, z: 0 } });
  if (broken === null || broken.fragments.length === 0)
    throw new RangeError(
      "The canonical empty bottle must expose its actual declared 40 J break",
    );
  const event: number = 1;
  const placement: ReturnType<typeof AutoMovieArchetypeFrame.upright> =
    AutoMovieArchetypeFrame.upright({ x: 0, y: 1.2, z: 0 });
  const fragments: readonly IArchetypeCaptureBreakageFragment[] =
    broken.fragments.map(
      (
        piece: AutoMovieArchetypeFracture.IPiece<
          AutoMovieArchetypeDrinkware.Dimension,
          AutoMovieArchetypeDrinkware.Affordance
        >,
      ): {
        piece: AutoMovieArchetypeFracture.IPiece<
          AutoMovieArchetypeDrinkware.Dimension,
          AutoMovieArchetypeDrinkware.Affordance
        >;
        flight: (t: number) => IAutoMovieProjectileState;
      } => ({
        piece,
        flight: AutoMovieEngineAir.prepareProjectile({
          origin: { ...placement.translation },
          velocity: { ...piece.velocity },
          gravity: { x: 0, y: -AutoMovieEngineGravity.STANDARD, z: 0 },
        }),
      }),
    );
  return {
    "fracture-beer-bottle": {
      duration: event + 0.35,
      instants: [
        { time: 0, label: "intact" },
        { time: event, label: "fracture" },
        { time: event + 0.35, label: "free-flight-window-end" },
      ],
      members: [
        {
          name: "actual-bottle-fracture",
          at: (t: number): IArchetypeCaptureBreakageAtResult => {
            if (t < event)
              return {
                archetype: AutoMovieArchetypeAssembly.of(
                  "capture-intact-bottle",
                  "Intact empty bottle",
                  {
                    bottle: { archetype: bottle, placement },
                  },
                ),
              };
            const members: Record<string, AutoMovieArchetypeAssembly.IMember> =
              {};
            if (broken.remainder !== null)
              members.remainder = { archetype: broken.remainder, placement };
            for (const fragment of fragments) {
              const state: IAutoMovieProjectileState = fragment.flight(
                t - event,
              );
              members[`fragment-${fragment.piece.id}`] = {
                archetype: fragment.piece.archetype,
                placement: AutoMovieArchetypeFrame.upright(state.position),
              };
            }
            return {
              archetype: AutoMovieArchetypeAssembly.of(
                "capture-broken-bottle",
                "Actual declared bottle pieces",
                members,
              ),
            };
          },
        },
      ],
    },
  };
}

interface IArchetypeCaptureBreakageFragment {
  piece: AutoMovieArchetypeFracture.IPiece<
    AutoMovieArchetypeDrinkware.Dimension,
    AutoMovieArchetypeDrinkware.Affordance
  >;
  flight: (t: number) => IAutoMovieProjectileState;
}

interface IArchetypeCaptureBreakageAtResult {
  archetype: AutoMovieArchetype;
}
