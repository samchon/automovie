import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The ATM read.
 */
export const SERVICE_CABINET_NCR: IAutoMovieModelSource = {
  type: "web",
  title: "NCR SelfServ 32 Site Preparation B006-6585-B000",
  address: "https://tranact.com/pdf/NCR-SS32-Site-Prep.pdf",
  reads: "p. 9, fascia 770 mm wide, 1575 mm high, 800 mm deep, shelf 763 mm high protruding 174 mm; pp. 14-15, heights from the base and depths from the shelf's front; pp. 17-18, each item's distance from the No. 5 key, drawn as a straight arrow on the fascia's front elevation, and its clock position, which gives only its side; the keypad on the centre line as drawn, not dimensioned",
};
