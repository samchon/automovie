import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IRailPlatformPartInput } from "./IRailPlatformPartInput";
import { RAIL_PLATFORM_BUILD } from "./RAIL_PLATFORM_BUILD";
import { RAIL_PLATFORM_COLORS } from "./RAIL_PLATFORM_COLORS";
import type { RailPlatformColored } from "./RailPlatformColored";
import type { RailPlatformDimension } from "./RailPlatformDimension";

type E = IAutoMovieModelDeclaration.IExpression<string>;

type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);

const sum = (...t: readonly E[]): E => AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);

const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]): Frame => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const port = (frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort =>
  AutoMovieArchetypeLocalFrame.port(frame, accepts);

/** Declare a level-boarding station platform on `+X` of the vehicle origin at rail-top height. */
export function declareRailPlatformPart(params: IRailPlatformPartInput = {}): IAutoMoviePartAssembly {
  const colors: Readonly<Record<RailPlatformColored, string>> = { ...RAIL_PLATFORM_COLORS, ...params.colors };
  const size = (name: RailPlatformDimension): E => params[name] ?? RAIL_PLATFORM_BUILD[name];
  const height = size("height");
  const length = size("length");
  const depth = size("depth");
  const strip = size("strip");
  const density = size("density");
  const edgeX = sum(half(size("vehicleWidth")), size("gap"));
  const deckDepth = diff(depth, strip);
  const stripX = sum(edgeX, half(strip));
  const deckX = sum(edgeX, strip, half(deckDepth));
  const midY = half(height);

  const mkBlock = (name: string, width: E, color: string, drawingKey: string): IAutoMoviePartLeaf => {
    const drawing = params.drawings?.[`body-${drawingKey}`];
    return AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed("concrete"),
        color,
        weight: { type: "density", kgPerM3: density },
        shape: { type: "box", width, height, depth: length },
      },
      ports: { base: port(idFrame()) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: port(idFrame(), "both"),
            stripMount: port(idFrame([stripX, midY, 0]), "support"),
            deckMount: port(idFrame([deckX, midY, 0]), "support"),
            platformPort: port(idFrame([sum(edgeX, half(depth)), height, 0]), "both"),
            edgePort: port(idFrame([edgeX, height, 0]), "both"),
          },
          {
            platform: AutoMovieArchetypeContact.pad({
              frame: AutoMovieArchetypeLocalFrame.facing([sum(edgeX, half(depth)), height, 0], [0, 1, 0]),
              width: depth,
              depth: length,
            }),
            platformEdge: AutoMovieArchetypeContact.ledge({
              frame: AutoMovieArchetypeLocalFrame.facing([edgeX, height, 0], [0, 1, 0], [0, 0, 1]),
              length,
              thickness: strip,
            }),
          },
        ),
      ),
      "platform-edge-strip": AutoMovieArchetypePart.use(mkBlock("platform-edge-strip", strip, colors.strip, "strip")),
      "platform-deck": AutoMovieArchetypePart.use(mkBlock("platform-deck", deckDepth, colors.deck, "deck")),
    },
    joins: {
      "platform-edge-strip": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "stripMount"), AutoMovieArchetypePart.ref("platform-edge-strip", "base")),
      "platform-deck": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "deckMount"), AutoMovieArchetypePart.ref("platform-deck", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      platform: AutoMovieArchetypePart.ref("body", "platformPort"),
      platformEdge: AutoMovieArchetypePart.ref("body", "edgePort"),
    },
    sites: {
      platform: AutoMovieArchetypePart.ref("body", "platform"),
      platformEdge: AutoMovieArchetypePart.ref("body", "platformEdge"),
    },
  });
}
