import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../sport/court/AutoMovieArchetypeTennisNet";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import { TENNIS_NET_PITCH } from "../racquet-geometry/TENNIS_NET_PITCH";
import { TENNIS_NET_TAPE } from "../racquet-geometry/TENNIS_NET_TAPE";
import { TENNIS_NET_TWINE } from "../racquet-geometry/TENNIS_NET_TWINE";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
import { TENNIS_NET_CORD } from "./TENNIS_NET_CORD";
import { TENNIS_NET_POST_ABOVE } from "./TENNIS_NET_POST_ABOVE";
import { TENNIS_NET_STRAP } from "./TENNIS_NET_STRAP";
import { TENNIS_NET_THICKNESS } from "./TENNIS_NET_THICKNESS";

/**
 * Square posts outside the court with a cord that falls from them to the centre
 * strap, and the taped net under it.
 */
export function declareTennisNet(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGoal.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const { width, height, post, offset, bar, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeTennisNet.Dimension, number>
    >;
  const span: number = width / 2 + offset;
  const tall: number = post + TENNIS_NET_POST_ABOVE;
  // The tape hangs from the cord's top, and the netting ends behind it.
  const fold: number = (TENNIS_NET_CORD - TENNIS_NET_TAPE) / 2;
  const hem: number = fold - TENNIS_NET_TAPE / 2 + TENNIS_NET_TWINE;
  const foot: number = TENNIS_NET_TWINE / 2;
  const binding: number = TENNIS_NET_CORD + TENNIS_NET_TWINE;
  const sides = [
    { name: "left", site: "leftPost", x: span },
    { name: "right", site: "rightPost", x: -span },
  ] as const;
  function tape(
    part: string,
    broad: number,
    from: { x: number; y: number },
    to: { x: number; y: number },
    normal: { x: number; y: number; z: number },
  ): IAutoMovieModelElement {
    return {
      id: part,
      color: "#f7f7f7",
      shape: {
        type: "sweep",
        sweep: {
          spine: {
            points: [
              { ...from, z: 0 },
              { ...to, z: 0 },
            ],
            normal,
          },
          correspondence: "parameter",
          stations: [
            {
              at: 0,
              section: {
                type: "polygon",
                points: [
                  { x: -broad / 2, y: -binding / 2 },
                  { x: broad / 2, y: -binding / 2 },
                  { x: broad / 2, y: binding / 2 },
                  { x: -broad / 2, y: binding / 2 },
                ],
              },
            },
          ],
        },
      },
    };
  }
  return {
    id,
    name: GOAL_BUILD_NAMES.tennisNet,
    dimensions,
    parts: [
      ...sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
        {
          id: `post-${name}`,
          color: "#2e5d3a",
          shape: { type: "box", width: bar, height: tall, depth: bar },
        },
        {
          id: `cord-${name}`,
          color: "#f7f7f7",
          shape: {
            type: "strut",
            radius: TENNIS_NET_CORD / 2,
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { y: height } },
          },
        },
        {
          // An undrawn panel that stops the ball and weighs behind the netting.
          id: `net-${name}`,
          color: "#1d1d1d",
          density: 0.05,
          opacity: 0,
          shape: {
            type: "box",
            width: span,
            height,
            depth: TENNIS_NET_THICKNESS,
          },
        },
        {
          id: `net-twine-${name}`,
          color: "#1d1d1d",
          shape: {
            type: "net",
            corners: [
              { x: 0, y: foot },
              { x, y: foot },
              { x, y: post + hem },
              { x: 0, y: height + hem },
            ],
            pitch: TENNIS_NET_PITCH,
            width: TENNIS_NET_TWINE,
            depth: TENNIS_NET_TWINE,
            lap: (2 * TENNIS_NET_TWINE) / 3,
          },
        },
        tape(
          `net-tape-${name}`,
          TENNIS_NET_TAPE,
          { x, y: post + fold },
          { x: 0, y: height + fold },
          { x: 0, y: 1, z: 0 },
        ),
      ]),
      tape(
        "net-strap",
        TENNIS_NET_STRAP,
        { x: 0, y: 0 },
        { x: 0, y: height + fold },
        { x: 1, y: 0, z: 0 },
      ),
    ],
    connections: sides.flatMap(({ name, x }): IAutoMovieModelConnection[] => [
      {
        parent: { part: null, offset: { x } },
        child: { part: `post-${name}`, align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: x / 2 } },
        child: { part: `net-${name}`, align: { y: "min" } },
      },
    ]),
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height } },
        length: TENNIS_NET_STRAP,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelSite<AutoMovieArchetypeTennisNet.Affordance> => ({
          id: site,
          kind: "bar",
          symmetry: "half",
          at: {
            part: `post-${name}`,
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: bar,
          length: tall,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
