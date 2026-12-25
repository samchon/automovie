import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * IKEA's RINGSTA/SKAFTET table lamp, read.
 */
export const LIGHT_TABLE_LAMP: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "IKEA RINGSTA/SKAFTET table lamp, 41 cm high, base 15 cm, shade 19 cm",
      address: "https://www.ikea.com/sa/en/p/ringsta-skaftet-table-lamp-white-nickel-plated-s79386565",
    },
    {
      type: "web",
      title: "IKEA SKAFTET table lamp base 404.059.56, 30 cm high, base 15 cm, net 0.62 kg",
      address: "https://www.ikea.com.tw/en/products/luminaires/table-lamps/skaftet-art-40405956",
    },
    {
      type: "web",
      title: "IKEA RINGSTA shade 904.040.92, 19 cm wide, 15 cm high",
      address: "https://www.ikea.com/gb/en/p/ringsta-lamp-shade-white-90404092/",
    },
    {
      type: "web",
      title: "IKEA RINGSTA shade 904.040.92, net 0.19 kg",
      address: "https://www.islas.ikea.es/elhierro/en/pd/ringsta-lamp-shade-white-art-90404092",
      reads: "read in a search engine's extract, since the page could not be opened",
    },
  ],
};
