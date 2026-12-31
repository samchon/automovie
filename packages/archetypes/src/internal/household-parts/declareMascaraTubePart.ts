import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypeFilling } from "../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeTurned } from "../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeFrame } from "../../templates/mechanisms/AutoMovieArchetypeFrame";
import { MAKEUP_ITEM_COLORS } from "../makeup-item/MAKEUP_ITEM_COLORS";
import { ownSizes } from "../object-parts/ownSizes";
import { type M, matterOf, port, site, withSites } from "./partKit";

/** An open mascara tube on its foot, without the wand that closes it. */
export function declareMascaraTubePart(
  params: AutoMovieArchetypeMakeupItem.IMascaraTubePartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["mascaraTube"],
): IAutoMoviePartAssembly {
  const { mascara } = params;
  const { size, kg } = ownSizes(reference, params, [params.neckLength]);
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { tubeLength, wallThickness: wall } = size;
  const tubeRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.tubeDiameter]);
  const capRadius: M = AutoMovieArchetypeMeasure.product([0.5, size.capDiameter]);
  const edge: M = AutoMovieArchetypeMeasure.product([0.5, wall]);
  const cut: M = AutoMovieArchetypeMeasure.difference(tubeRadius, edge);
  const inner: M = AutoMovieArchetypeMeasure.difference(tubeRadius, wall);
  const neck: M = AutoMovieArchetypeMeasure.difference(capRadius, wall);
  const mouth: M = AutoMovieArchetypeMeasure.difference(neck, wall);
  const rise: M = params.neckLength ?? AutoMovieArchetypeMeasure.product([0.4, size.capLength]);
  const room: M = AutoMovieArchetypeMeasure.difference(tubeLength, AutoMovieArchetypeMeasure.product([2, wall]));
  const shoulder: M = AutoMovieArchetypeMeasure.difference(tubeLength, wall);
  const plastic = matterOf("plastic", kg, colors.tube);

  const tubeBottom = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: cut },
      { y: edge, radius: tubeRadius },
      { y: wall, radius: tubeRadius },
    ],
    matter: plastic,
  });
  const tube = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: tubeRadius, bore: inner },
        { y: room, radius: tubeRadius, bore: inner },
      ],
      matter: plastic,
    }),
    {
      tubeBody: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, room]), 0],
        [0, 0, 1],
        { type: "span", length: tubeLength, radius: tubeRadius },
        { along: [0, 1, 0], material: "plastic" },
      ),
    },
  );
  const shoulderPart = withSites(
    AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: tubeRadius, bore: mouth },
        { y: edge, radius: tubeRadius, bore: mouth },
        { y: wall, radius: cut, bore: mouth },
      ],
      matter: plastic,
    }),
    {
      wandSeat: site(
        [0, wall, 0],
        [0, 1, 0],
        {
          type: "round",
          radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([cut, neck])]),
          thickness: AutoMovieArchetypeMeasure.difference(cut, neck),
        },
        { along: [1, 0, 0], material: "plastic" },
      ),
    },
  );
  const neckPart = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: neck, bore: mouth },
      { y: rise, radius: neck, bore: mouth },
    ],
    matter: plastic,
  });
  const fill = {
    room: { type: "cylinder" as const, radius: inner, height: room },
    level: { share: mascara?.level ?? 0 },
    repose: 90,
    look: { color: colors.mascara, roughness: 0.5 },
  };
  const contents = mascara === undefined
    ? undefined
    : mascara.density === undefined
      ? AutoMovieArchetypeFilling.part(fill)
      : AutoMovieArchetypeFilling.part({ ...fill, density: mascara.density });
  const carrier = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "both"),
    bottom: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "support"),
    tube: port([0, wall, 0], [0, 1, 0], [1, 0, 0], "support"),
    shoulder: port([0, shoulder, 0], [0, 1, 0], [1, 0, 0], "support"),
    neck: port([0, tubeLength, 0], [0, 1, 0], [1, 0, 0], "support"),
    contents: port([0, wall, 0], [0, 1, 0], [1, 0, 0], "support"),
  });
  const members: Record<string, IAutoMovieArchetypeMounted.IFixed> = {
    tubeBottom: { part: tubeBottom, at: AutoMovieArchetypePart.ref("body", "bottom"), demand: { mount: "base" } },
    tube: { part: tube, at: AutoMovieArchetypePart.ref("body", "tube"), demand: { mount: "base" } },
    shoulder: { part: shoulderPart, at: AutoMovieArchetypePart.ref("body", "shoulder"), demand: { mount: "base" } },
    neck: { part: neckPart, at: AutoMovieArchetypePart.ref("body", "neck"), demand: { mount: "base" } },
  };
  if (contents !== undefined)
    members.contents = {
      part: contents,
      at: AutoMovieArchetypePart.ref("body", "contents"),
      demand: { mount: "base" },
    };
  return AutoMovieArchetypeFrame.part({
    base: "body",
    body: carrier,
    members,
    publish: {
      ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      sites: {
        tubeBody: AutoMovieArchetypePart.ref("tube", "tubeBody"),
        wandSeat: AutoMovieArchetypePart.ref("shoulder", "wandSeat"),
      },
      ...(contents === undefined
        ? {}
        : { controls: { filling: AutoMovieArchetypePart.ref("contents", "filling") } }),
      ...(kg === undefined ? {} : { totalKg: kg }),
    },
  });
}
