import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * IKEA's RINGSTA/SKAFTET floor lamp, read.
 */
export const LIGHT_FLOOR_LAMP: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "IKEA RINGSTA/SKAFTET floor lamp, 153 cm high, base 29 cm, shade 42 cm",
      address: "https://www.ikea.com/gb/en/p/ringsta-skaftet-floor-lamp-white-nickel-plated-s99387446",
    },
    {
      type: "web",
      title: "IKEA SKAFTET floor lamp base 804.055.39, 130 cm high, base 29 cm, net 3.06 kg",
      address: "https://www.ikea.com.tw/en/products/luminaires/floor-lamps/skaftet-art-80405539",
    },
    {
      type: "web",
      title: "IKEA RINGSTA shade 704.053.61, 42 cm wide, 31 cm high, net 0.49 kg",
      address: "https://www.ikea.is/en/products/lighting/luminaires/shades-bases-and-cord-set/ringsta-lamp-shade-art-70405361",
    },
  ],
};
