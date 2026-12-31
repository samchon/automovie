import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { JOINERY_DRESSES } from "../../detail-forms/JOINERY_DRESSES";
import { EASED_ROD } from "../mechanism/EASED_ROD";
import { boreFit } from "./boreFit";
import { serviceSize } from "./serviceSize";

type E = IAutoMovieModelDeclaration.IExpression<string>;

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const steel = () => ({ ...AutoMovieArchetypeMatter.shared("steel"), weight: { type: "allocated" as const } });

/**
 * Declare a hub whose flange and pilot turn on a carrier that stands still.
 * The axle lies along `+X` at the wheel radius above the origin; the wheel seats at `X = 0`.
 */
export function declareServiceHubPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = serviceSize(params);
  const { radius, flangeThickness, pilotRadius, pilotLength, carrierLength, carrierDrop } = size;
  const axle: readonly [E, E, E] = [0, radius, 0];
  const across = AutoMovieArchetypeLocalFrame.facing(axle, [1, 0, 0], [0, 1, 0]);
  const flangeAt = AutoMovieArchetypeLocalFrame.facing([neg(flangeThickness), radius, 0], [1, 0, 0], [0, 1, 0]);
  const tipAt = AutoMovieArchetypeLocalFrame.facing([pilotLength, radius, 0], [1, 0, 0], [0, 1, 0]);
  const inboard: E = diff(neg(flangeThickness), half(carrierLength));

  const leafOf = (
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...steel(), shape },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawing === undefined ? {} : { drawing }),
    });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
            carrierMount: AutoMovieArchetypeLocalFrame.port(idFrame([inboard, radius, 0]), "support"),
            spinPivot: AutoMovieArchetypeLocalFrame.port(across, "support"),
            liftMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([inboard, diff(radius, carrierDrop), 0], [0, -1, 0]), "both"),
          },
          {
            liftMount: AutoMovieArchetypeContact.pad({
              frame: AutoMovieArchetypeLocalFrame.facing([inboard, diff(radius, carrierDrop), 0], [0, -1, 0]),
              width: carrierLength,
              depth: size.carrierDepth,
            }),
          },
        ),
      ),
      "body-carrier": AutoMovieArchetypePart.use(
        leafOf({ type: "box", width: carrierLength, height: prod(2, carrierDrop), depth: size.carrierDepth }, params.drawings?.["body-carrier"] ?? JOINERY_DRESSES.board),
      ),
      spin: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(across, "base"),
            flangeMount: AutoMovieArchetypeLocalFrame.port(flangeAt, "support"),
            pilotMount: AutoMovieArchetypeLocalFrame.port(across, "support"),
            mount: AutoMovieArchetypeLocalFrame.port(across, "support", boreFit(pilotRadius)),
            fastenerMount: AutoMovieArchetypeLocalFrame.port(tipAt, "both"),
          },
          {
            mount: AutoMovieArchetypeContact.round({ frame: across, radius: pilotRadius }),
            fastenerMount: AutoMovieArchetypeContact.point({ frame: tipAt }),
          },
        ),
      ),
      "spin-flange": AutoMovieArchetypePart.use(
        leafOf({ type: "tube", stations: [{ y: 0, outer: size.flangeRadius, inner: 0 }, { y: flangeThickness, outer: size.flangeRadius, inner: 0 }] }, params.drawings?.["spin-flange"] ?? EASED_ROD),
      ),
      "spin-pilot": AutoMovieArchetypePart.use(
        leafOf({ type: "tube", stations: [{ y: 0, outer: pilotRadius, inner: 0 }, { y: pilotLength, outer: pilotRadius, inner: 0 }] }, params.drawings?.["spin-pilot"] ?? EASED_ROD),
      ),
    },
    joins: {
      "body-carrier": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "carrierMount"), AutoMovieArchetypePart.ref("body-carrier", "origin")),
      spin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "spinPivot"), AutoMovieArchetypePart.ref("spin", "root"), "endless"),
      "spin-flange": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("spin", "flangeMount"), AutoMovieArchetypePart.ref("spin-flange", "origin")),
      "spin-pilot": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("spin", "pilotMount"), AutoMovieArchetypePart.ref("spin-pilot", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      liftMount: AutoMovieArchetypePart.ref("body", "liftMount"),
      mount: AutoMovieArchetypePart.ref("spin", "mount"),
      fastenerMount: AutoMovieArchetypePart.ref("spin", "fastenerMount"),
    },
    sites: {
      liftMount: AutoMovieArchetypePart.ref("body", "liftMount"),
      mount: AutoMovieArchetypePart.ref("spin", "mount"),
      fastenerMount: AutoMovieArchetypePart.ref("spin", "fastenerMount"),
    },
    controls: { spin: { joint: "spin" } },
    totalKg: params.mass ?? 12,
  });
}
