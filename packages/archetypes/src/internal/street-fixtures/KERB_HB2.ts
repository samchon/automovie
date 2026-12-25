import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A kerb unit, read.
 */
export const KERB_HB2: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Marshalls, half battered kerb HB2 to BS EN 1340",
      address: "https://media.marshalls.co.uk/image/upload/v1523957771/125_x_255_Half_Battered_Kerb_Datasheet.pdf",
      reads: "125 x 255 x 915 mm work size",
    },
    {
      type: "web",
      title: "The Landscape Centre, 125 x 255 x 915 mm HB straight kerb",
      address: "https://the-landscape-centre.co.uk/125x255-915mm-hb-straight-kerb-g05080040",
      reads: "72 kg",
    },
  ],
};
