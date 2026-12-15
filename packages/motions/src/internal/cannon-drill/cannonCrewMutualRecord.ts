import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";

/**
 * Mutual cast mapping a five-station field-gun crew (`n1`, `n2`, `n3`,
 * `gunner`, `n4`) onto each station's drill act.
 */
export function cannonCrewMutualRecord(): IAutoMovieMotionHumanMutual<
  AutoMovieMotionHumanCannon.ICrewParams,
  AutoMovieMotionHumanCannon.CrewRole
> {
  return {
    name: "cannonCrew",
    roles: ["n1", "n2", "n3", "gunner", "n4"],
    act: (
      role: AutoMovieMotionHumanCannon.CrewRole,
      params: AutoMovieMotionHumanCannon.ICrewParams,
    ): IAutoMovieMotionHumanMutual.IAct => {
      switch (role) {
        case "n1":
          return {
            name: params.boreAct ?? "sponge",
            params: {
              gun: params.gun,
              rammer: params.rammer,
              ...(params.boreDepth === undefined ? {} : { depth: params.boreDepth }),
              ...(params.hands?.n1 === undefined ? {} : { hand: params.hands.n1 }),
            },
          };
        case "n2":
          return {
            name: "load",
            params: {
              gun: params.gun,
              charge: params.charge,
              ...(params.hands?.n2 === undefined ? {} : { hand: params.hands.n2 }),
            },
          };
        case "n3":
          return {
            name: "prime",
            params:
              params.primeKind === "cover"
                ? {
                    kind: "cover" as const,
                    gun: params.gun,
                    ...(params.coverHold === undefined ? {} : { hold: params.coverHold }),
                    ...(params.hands?.n3 === undefined ? {} : { hand: params.hands.n3 }),
                  }
                : params.primeKind === "seat"
                  ? {
                      kind: "seat" as const,
                      gun: params.gun,
                      primer: params.primer!,
                      ...(params.hands?.n3 === undefined ? {} : { hand: params.hands.n3 }),
                    }
                  : {
                      kind: "prick" as const,
                      gun: params.gun,
                      wire: params.wire,
                      ...(params.ventDepth === undefined ? {} : { depth: params.ventDepth }),
                      ...(params.hands?.n3 === undefined ? {} : { hand: params.hands.n3 }),
                    },
          };
        case "gunner":
          return {
            name: "point",
            params:
              params.layTurn === undefined
                ? {
                    kind: "traverse" as const,
                    gun: params.gun,
                    ...(params.traverseHold === undefined ? {} : { hold: params.traverseHold }),
                    ...(params.hands?.gunner === undefined ? {} : { hand: params.hands.gunner }),
                  }
                : {
                    kind: "elevate" as const,
                    gun: params.gun,
                    turn: params.layTurn,
                    ...(params.hands?.gunner === undefined ? {} : { hand: params.hands.gunner }),
                  },
          };
        case "n4":
          return {
            name: "pullLanyard",
            params: {
              gun: params.gun,
              ...(params.lanyardTravel === undefined ? {} : { travel: params.lanyardTravel }),
              ...(params.hands?.n4 === undefined ? {} : { hand: params.hands.n4 }),
            },
          };
      }
    },
  };
}
