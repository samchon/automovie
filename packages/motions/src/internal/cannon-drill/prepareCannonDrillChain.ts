import { AutoMovieCoreChain } from "@automovie/core";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { prepareCannonLanyardPull } from "./prepareCannonLanyardPull";
import { prepareCannonLoad } from "./prepareCannonLoad";
import { prepareCannonPoint } from "./prepareCannonPoint";
import { prepareCannonPrime } from "./prepareCannonPrime";
import { prepareCannonRam } from "./prepareCannonRam";
import { prepareCannonSponge } from "./prepareCannonSponge";

/**
 * Compose a field gun crew's interlocked drill (`sponge` -> `load` -> `ram` ->
 * `prime` -> `point` -> `pullLanyard`) as parallel chains synchronised by
 * shared event cues in causal dependency order, without recursive partner
 * re-solves.
 */
export function prepareCannonDrillChain(
  props: AutoMovieMotionHumanCannon.IDrillComposition,
): IAutoMovieChain {
  const { chains, scene }: AutoMovieMotionHumanCannon.IDrillComposition = props;
  const subjects: readonly string[] = [
    chains.n1.subject,
    chains.n2.subject,
    chains.n3.subject,
    chains.gunner.subject,
    chains.n4.subject,
  ];
  for (let i: number = 0; i < subjects.length; ++i) {
    for (let j: number = 0; j < i; ++j) {
      if (subjects[i] === subjects[j])
        throw new Error(
          `one performer takes two cannon crew stations: ${subjects[i]}`,
        );
    }
  }
  const prefix: string = props.anchorPrefix ?? "cannon-";
  const spongeAnchor: string = `${prefix}sponge`;
  const loadAnchor: string = `${prefix}load`;
  const ramAnchor: string = `${prefix}ram`;
  const primeAnchor: string = `${prefix}prime`;
  const pointAnchor: string = `${prefix}point`;
  const fireAnchor: string = `${prefix}fire`;

  // Split multi-beat stations (`n1` sponge/ram, optional `n3` cover/prime) into
  // separate parallel branches in causal cue order so the schedule resolves the
  // interlock (`sponge` -> `load` -> `ram` -> `prime` -> `point` -> `fire`) as
  // an acyclic DAG without a sequence cycle between `n1` and `n2`.
  const n1Sponge: AutoMovieMotionHumanChainCore = chains.n1.play({
    name: "sponge",
    template: prepareCannonSponge,
    anchor: spongeAnchor,
    params: {
      gun: scene.gun,
      rammer: scene.rammer,
      ...(scene.boreDepth === undefined ? {} : { depth: scene.boreDepth }),
      ...(scene.hands?.n1 === undefined ? {} : { hand: scene.hands.n1 }),
      ...(scene.manner === undefined ? {} : { manner: scene.manner }),
    },
  });

  const n3Cover: AutoMovieMotionHumanChainCore | undefined =
    scene.coverHold === undefined
      ? undefined
      : chains.n3
          .play({
            name: "prime",
            template: prepareCannonPrime,
            anchor: `${prefix}cover`,
            params: {
              kind: "cover",
              gun: scene.gun,
              hold: scene.coverHold,
              ...(scene.hands?.n3 === undefined ? {} : { hand: scene.hands.n3 }),
              ...(scene.manner === undefined ? {} : { manner: scene.manner }),
            },
          })
          .sync({ of: spongeAnchor, event: "ready" });

  const n2Load: AutoMovieMotionHumanChainCore = chains.n2
    .play({
      name: "load",
      template: prepareCannonLoad,
      anchor: loadAnchor,
      params: {
        gun: scene.gun,
        charge: scene.charge,
        ...(scene.chargeVia === undefined ? {} : { via: scene.chargeVia }),
        ...(scene.hands?.n2 === undefined ? {} : { hand: scene.hands.n2 }),
      },
    })
    .sync({ of: spongeAnchor, event: "relax" });

  const n1Ram: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject(
    chains.n1.subject,
  )
    .play({
      name: "ram",
      template: prepareCannonRam,
      anchor: ramAnchor,
      params: {
        gun: scene.gun,
        rammer: scene.rammer,
        ...(scene.ramTip === undefined ? {} : { tip: scene.ramTip }),
        ...(scene.boreDepth === undefined ? {} : { depth: scene.boreDepth }),
        ...(scene.hands?.n1 === undefined ? {} : { hand: scene.hands.n1 }),
        ...(scene.manner === undefined ? {} : { manner: scene.manner }),
      },
    })
    .sync({ of: loadAnchor, event: "end" });

  const n3PrimeBase: AutoMovieMotionHumanChainCore =
    n3Cover === undefined
      ? chains.n3
      : AutoMovieMotionHumanChain.subject(chains.n3.subject);

  const n3Prime: AutoMovieMotionHumanChainCore = n3PrimeBase
    .play({
      name: "prime",
      template: prepareCannonPrime,
      anchor: primeAnchor,
      params: {
        kind: "prick",
        gun: scene.gun,
        wire: scene.wire,
        ...(scene.ventDepth === undefined ? {} : { depth: scene.ventDepth }),
        ...(scene.hands?.n3 === undefined ? {} : { hand: scene.hands.n3 }),
        ...(scene.manner === undefined ? {} : { manner: scene.manner }),
      },
    })
    .sync({ of: ramAnchor, event: "relax" });

  const gunnerPoint: AutoMovieMotionHumanChainCore = chains.gunner
    .play({
      name: "point",
      template: prepareCannonPoint,
      anchor: pointAnchor,
      params:
        scene.layTurn === undefined
          ? {
              kind: "traverse",
              gun: scene.gun,
              ...(scene.traverseHold === undefined ? {} : { hold: scene.traverseHold }),
              ...(scene.hands?.gunner === undefined ? {} : { hand: scene.hands.gunner }),
              ...(scene.manner === undefined ? {} : { manner: scene.manner }),
            }
          : {
              kind: "elevate",
              gun: scene.gun,
              turn: scene.layTurn,
              ...(scene.hands?.gunner === undefined ? {} : { hand: scene.hands.gunner }),
              ...(scene.manner === undefined ? {} : { manner: scene.manner }),
            },
    })
    .sync({ of: primeAnchor, event: "relax" });

  const n4Fire: AutoMovieMotionHumanChainCore = chains.n4
    .play({
      name: "pullLanyard",
      template: prepareCannonLanyardPull,
      anchor: fireAnchor,
      params: {
        gun: scene.gun,
        ...(scene.lanyardTravel === undefined ? {} : { travel: scene.lanyardTravel }),
        ...(scene.hands?.n4 === undefined ? {} : { hand: scene.hands.n4 }),
        ...(scene.manner === undefined ? {} : { manner: scene.manner }),
      },
    })
    .sync(
      scene.command === undefined
        ? { of: pointAnchor, event: "relax" }
        : { of: scene.command.of, event: scene.command.event },
    );

  const parts: IAutoMovieComposition[] = [
    n1Sponge.node,
    ...(n3Cover === undefined ? [] : [n3Cover.node]),
    n2Load.node,
    n1Ram.node,
    n3Prime.node,
    gunnerPoint.node,
    n4Fire.node,
  ];
  return new AutoMovieCoreChain({
    type: "parallel",
    parts,
  });
}
