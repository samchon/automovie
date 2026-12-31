import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Origin of a ribbon medal's disc and mass.
 *
 * @reference [Hodges Badge](https://hodgesbadge.com/products/3-hh-award-medal-w-satin-neck-ribbon):
 *   the 3 in of an award medal cast to order.
 * @reference [Olympic Games Museum](https://www.olympic-museum.de/w_medals/olympic-games-winner-medal-2021.php):
 *   the Tokyo 2020 medals' 85 mm, the bronze one's 450 g and the gold one's
 *   556 g.
 */
export const MEDAL_MEDAL_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Olympic Museum, the winners' medals of Tokyo 2020",
      address: "https://www.olympic-museum.de/w_medals/olympic-games-winner-medal-2021.php",
      reads: "85 mm across, from the bronze one's 450 g to the gold one's 556 g",
    },
    {
      type: "web",
      title: "Hodges Badge, 3 in award medal",
      address: "https://hodgesbadge.com/products/3-hh-award-medal-w-satin-neck-ribbon",
      reads: "the least width, 3 in",
    },
  ],
};
