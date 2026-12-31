import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

/** Inputs for a counted stack of playing cards coupled into a fan. */
export interface IFannedCardGroupInput {
  readonly stock: IAutoMoviePartLeaf;
  readonly back: IAutoMoviePartLeaf;
  readonly thick: Measure;
  readonly pivotX: Measure;
  readonly pivotZ: Measure;
  readonly fanName: "fan" | "fanPivot";
  readonly fanTurn: Measure;
  readonly cards: number;
  readonly reason: string;
  readonly topSites?: Readonly<Record<string, Surface>>;
}

/** Build a counted card group where every card hinges about the fan pivot as a follower of the top card. */
export function fannedCardGroup(
  input: IFannedCardGroupInput,
): IAutoMoviePartAssembly.IGroup {
  const { stock, back, thick, pivotX, pivotZ, fanName, fanTurn, cards, reason } = input;
  const deck: boolean = fanName === "fanPivot";
  const upperParent = deck ? "cutFrame" : "rig";
  const count = { name: "cards", value: cards, least: 2, reason };
  const top = AutoMovieArchetypeMeasure.difference(cards, 1);

  const makeCard = (
    indexToken: IAutoMovieCountedGroup.Index,
    ratio: Measure | undefined,
    reverse: boolean,
    parent: "rig" | "cutFrame",
    extraSites?: Readonly<Record<string, Surface>>,
  ): IAutoMoviePartAssembly.IGroupBody => {
    const level: Measure = AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.quantity(indexToken), 0.5]),
      thick,
    ]);
    const negLevel: Measure = AutoMovieArchetypeMeasure.product([-1, level]);
    const leader: boolean = indexToken === "{stack.last}";
    const name: string = leader ? fanName : `card${indexToken}`;
    const cardKey: string = `card${indexToken}`;
    const backKey = `back${indexToken}`;
    const mount = ratio === undefined ? "rest" : "pivot";
    const leaf: IAutoMoviePartLeaf = {
      ...stock,
      ports: {
        ...stock.ports,
        [mount]: {
          accepts: "both",
          frame: {
            type: "facing",
            xyz: ratio === undefined ? [0, negLevel, 0] : [pivotX, negLevel, pivotZ],
            out: [0, 1, 0],
            along: [1, 0, 0],
          },
        },
      },
      ...(extraSites === undefined ? {} : { sites: extraSites }),
    };
    const uses = {
      [cardKey]: AutoMovieArchetypePart.use(leaf),
      [backKey]: AutoMovieArchetypePart.use(back),
    };
    const print = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(cardKey, "top"),
      AutoMovieArchetypePart.ref(backKey, "base"),
    );
    const to = AutoMovieArchetypePart.ref(cardKey, mount);
    if (ratio === undefined) {
      return {
        uses,
        joins: {
          [cardKey]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(parent, "floor"), to),
          [backKey]: print,
        },
      };
    }
    const travel: Measure = AutoMovieArchetypeMeasure.product([ratio, fanTurn]);
    const range: readonly [Measure, Measure] = reverse ? [travel, 0] : [0, travel];
    return {
      uses,
      joins: {
        [name]: AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref(parent, "pivotBase"),
          to,
          range,
          leader ? undefined : { drive: "follower" },
        ),
        [backKey]: print,
      },
      controls: { [name]: { joint: name } },
      ...(extraSites === undefined
        ? {}
        : {
            sites: Object.fromEntries(
              Object.keys(extraSites).map((siteName: string) => [
                siteName,
                AutoMovieArchetypePart.ref(cardKey, siteName),
              ]),
            ),
          }),
      ...(leader
        ? {}
        : {
            rig: {
              couplings: [
                AutoMovieArchetypeCoupling.follow(
                  { id: `${name}Follows`, leader: fanName, follower: name },
                  ratio,
                ),
              ],
            },
          }),
    };
  };

  const share: Measure = AutoMovieArchetypeMeasure.ratio(
    AutoMovieArchetypeMeasure.quantity("{card}"),
    top,
  );
  const ratio: Measure = deck
    ? share
    : AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([2, share]), 1);
  const upperBody: IAutoMoviePartAssembly.IGroupBody = makeCard("{card}", ratio, false, upperParent);
  const lowerBody: IAutoMoviePartAssembly.IGroupBody = makeCard(
    "{card}",
    ratio,
    !deck,
    "rig",
  );
  const bottomBody: IAutoMoviePartAssembly.IGroupBody = makeCard(
    "{stack.first}",
    deck ? undefined : -1,
    !deck,
    "rig",
  );
  const topBody: IAutoMoviePartAssembly.IGroupBody = makeCard(
    "{stack.last}",
    1,
    false,
    upperParent,
    input.topSites,
  );

  return {
    index: "stack",
    count,
    atFirst: {
      ...bottomBody,
      groups: [
        {
          index: "card",
          count,
          first: 1,
          extra: -2,
          firstHalf: lowerBody,
          atMiddle: deck ? upperBody : makeCard("{card}", undefined, false, upperParent),
          lastHalf: upperBody,
        },
      ],
    },
    atLast: topBody,
  };
}
