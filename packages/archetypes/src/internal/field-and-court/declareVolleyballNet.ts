import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { squareNet } from "../contact-surfaces/squareNet";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";
import { VOLLEYBALL_NET_BUILD } from "./VOLLEYBALL_NET_BUILD";
import { limpNet } from "./limpNet";
import { netHem } from "./netHem";

/**
 * A net hung by its top at its class's height under its top band, an antenna over
 * each side line and round posts outside them.
 *
 * The undrawn panel behind the meshes is what a ball meets and what has the
 * net's mass. With a measured mesh it hangs limp from the top band, tied back at its
 * two lower corners, and gives under the ball.
 */
export function declareVolleyballNet(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeVolleyballNet.Dimension>,
  params: AutoMovieArchetypeVolleyballNet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeVolleyballNet.Dimension
> {
  const { side, antenna, band, pitch, twine } = {
    ...VOLLEYBALL_NET_BUILD,
    ...params.build,
  };
  const colors = { ...COURT_COLORS.volleyballNet, ...params.colors };
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const board = { dimension: "board" } as const;
  const post = { dimension: "post" } as const;
  const mass = { dimension: "mass" } as const;
  // The posts stand the drawn offset outside the side lines.
  const stand = (toward: number) => ({
    operator: "+",
    left: scaled<AutoMovieArchetypeVolleyballNet.Dimension>(toward, side),
    right: { operator: "*", left: { dimension: "offset" }, right: toward },
  } as const);
  const foot = ({ operator: "-", left: height, right: board } as const);
  const hem = ({ operator: "-", left: height, right: band } as const);
  const end = (toward: number) => ({
    operator: "*",
    left: width,
    right: { operator: "*" as const, left: toward, right: 0.5 },
  } as const);
  const sides = [
    {
      name: "left",
      site: "leftPost",
      post: stand(1),
      sideline: side,
    },
    {
      name: "right",
      site: "rightPost",
      post: stand(-1),
      sideline: -side,
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "volleyballNet",
    name: "volleyball net",
    draw,
    parts: [
      ...sides.map(
        (
          { name, post: x },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeVolleyballNet.Dimension> => ({
          id: `post-${name}`,
          color: colors.post,
          shape: {
            type: "strut",
            radius: scaled<AutoMovieArchetypeVolleyballNet.Dimension>(0.5, params.postDiameter),
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: post } },
          },
        }),
      ),
      {
        // Undrawn: it stops the ball and weighs behind the meshes.
        id: "net",
        color: colors.net,
        ...(params.mesh === undefined
          ? { density: params.netDensity }
          : limpNet(
              params.mesh,
              { pitch, twine },
              ["hemTop", "hemFootLeft", "hemFootRight"],
              ["net-twine"],
            )),
        opacity: 0,
        shape: {
          type: "box",
          width,
          height: board,
          depth: params.meshDepth,
        },
      },
      {
        id: "net-twine",
        color: colors.net,
        drawn: true,
        shape: squareNet<AutoMovieArchetypeVolleyballNet.Dimension>({
          corners: [
            { x: end(-1), y: foot },
            { x: end(1), y: foot },
            { x: end(1), y: hem },
            { x: end(-1), y: hem },
          ],
          pitch,
          twine,
        }),
      },
      {
        id: "net-band",
        color: colors.band,
        density: params.netDensity,
        shape: { type: "box", width, height: band, depth: sum<AutoMovieArchetypeVolleyballNet.Dimension>(params.meshDepth, scaled(2, twine)) },
      },
      ...sides.map(
        (
          { name, sideline: x },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeVolleyballNet.Dimension> => ({
          id: `antenna-${name}`,
          color: colors.antenna,
          shape: {
            type: "strut",
            radius: params.antennaRadius,
            from: { part: "net", align: { y: "min" }, offset: { x } },
            to: {
              part: "net",
              align: { y: "max" },
              offset: { x, y: antenna },
            },
          },
        }),
      ),
    ],
    // The antennas stand in the net's plane.
    fits: [
      { parts: ["net-twine", "net-band", ...sides.map(({ name }) => `antenna-${name}`)], depth: params.antennaRadius },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "net", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "net-band", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: null, offset: { y: height } },
        length: width,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeVolleyballNet.Affordance>, AutoMovieArchetypeVolleyballNet.Dimension> => ({
          id: site,
          symmetry: "round",
          at: {
            part: `post-${name}`,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: params.postDiameter,
          length: post,
        }),
      ),
      ...(params.mesh === undefined
        ? []
        : [
            netHem<AutoMovieArchetypeVolleyballNet.Hem, AutoMovieArchetypeVolleyballNet.Dimension>(
              "hemTop",
              { x: end(-1), y: height, z: 0 },
              { x: end(1), y: height, z: 0 },
              { x: 0, y: 0, z: 1 },
              scaled<AutoMovieArchetypeVolleyballNet.Dimension>(2, band),
            ),
            ...([["hemFootLeft", 1], ["hemFootRight", -1]] as const).map((
              [id, toward],
            ) =>
              // The lowest mesh at the end of the net, where a cord draws it to the post.
              netHem<AutoMovieArchetypeVolleyballNet.Hem, AutoMovieArchetypeVolleyballNet.Dimension>(
                id,
                { x: end(toward), y: foot, z: 0 },
                { x: end(toward), y: sum(foot, pitch), z: 0 },
                { x: 0, y: 0, z: 1 },
                pitch,
              ),
            ),
          ]),
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
