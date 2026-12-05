import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IServiceCabinetCabinet } from "./IServiceCabinetCabinet";
import { beginServiceCabinet } from "./beginServiceCabinet";
import { facesServiceCabinet } from "./facesServiceCabinet";
import { AutoMovieArchetypePayStation } from "../../architecture/AutoMovieArchetypePayStation";

/**
 * A parking pay station with a raised control head, a front contact and a side
 * contact.
 */
export function createPayStationArchetype(
  params: AutoMovieArchetypePayStation.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePayStation.Affordance,
  AutoMovieArchetypePayStation.Dimension
> {
  const cabinet: IServiceCabinetCabinet<AutoMovieArchetypePayStation.Affordance> =
    beginServiceCabinet(
      "payStation",
      "pay station",
      "#2b5797",
      params,
      seed,
    );
  const {
    builder,
    width,
    height,
    depth,
  }: IServiceCabinetCabinet<AutoMovieArchetypePayStation.Affordance> =
    cabinet;
  builder.box(
    "spacer",
    AutoMovieEngineVector3.create(width, HEAD.spacer, depth),
    AutoMovieEngineVector3.create(0, height + HEAD.spacer / 2, 0),
    { color: "#2b5797" },
  );
  builder.box(
    "head",
    AutoMovieEngineVector3.create(HEAD.width, HEAD.height, HEAD.depth),
    AutoMovieEngineVector3.create(
      0,
      height + HEAD.spacer + HEAD.height / 2,
      0,
    ),
    { color: "#2b5797" },
  );
  facesServiceCabinet(cabinet);
  return cabinet.builder.build(cabinet.mass);
}

/**
 * A pay station's head on its body, metres: the StradaPAL's 90 mm spacer and
 * its 475 x 226 x 379 mm top.
 */
const HEAD: Readonly<IHead> = {
  spacer: 0.09,
  width: 0.475,
  height: 0.226,
  depth: 0.379,
};

interface IHead {
  spacer: number;
  width: number;
  height: number;
  depth: number;
}
