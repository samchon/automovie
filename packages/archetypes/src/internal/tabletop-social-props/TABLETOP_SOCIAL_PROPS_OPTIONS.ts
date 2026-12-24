import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

/**
 * The limits of each prop's measurements. A prop reports a measurement that
 * only another prop has.
 */
export const TABLETOP_SOCIAL_PROPS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeTabletopSocialProps.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeTabletopSocialProps.Dimension>
  >
> = {
  cardDeck: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      cardWidth: "The hand spans a card's width.",
      cardLength: "A card has a long edge.",
      cardThickness: "A card is a stiff sheet.",
      cut: "The upper half slides off the lower one.",
      fanInset: "The thumb holds the fan inside the cards' corner.",
      fanAngle: "The cards spread into a fan.",
      corner: "A card's corners are cut off.",
      margin: "The printed back has a white margin.",
      mass: "The deck weighs something.",
    }),
  },
  singleCard: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      cardWidth: "The hand spans a card's width.",
      cardLength: "A card has a long edge.",
      cardThickness: "A card is a stiff sheet.",
      fanInset: "The thumb holds the fan inside the cards' corner.",
      corner: "A card's corners are cut off.",
      margin: "The printed back has a white margin.",
      mass: "The card weighs something.",
    }),
  },
  cardHand: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      cardWidth: "The hand spans a card's width.",
      cardLength: "A card has a long edge.",
      cardThickness: "A card is a stiff sheet.",
      fanInset: "The fingers hold the cards inside their short edge.",
      fanAngle: "The cards spread into a fan.",
      corner: "A card's corners are cut off.",
      margin: "The printed back has a white margin.",
      mass: "The cards weigh something.",
    }),
  },
  matchbox: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      width: "The fingers pinch the box across its width.",
      height: "The box holds a layer of matches.",
      length: "The box is as long as its matches.",
      wall: "The box is folded card.",
      play: "The tray slides free of the sleeve.",
      strikeLength: "A match is drawn along the striking strip.",
      strikeThickness: "The striking strip is a coat on the sleeve.",
      trayTravel: "The tray slides out of the sleeve.",
      stickLength: "The matches have a length.",
      stickWidth: "The matches are split sticks.",
      headLength: "The head covers the stick's end.",
      headDiameter: "The head is round.",
      mass: "The box weighs something.",
    }),
  },
  matchStick: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      stickLength: "The match has a length.",
      stickWidth: "The match is a split stick.",
      headLength: "The head covers the stick's end.",
      headDiameter: "The head is round.",
      mass: "The match weighs something.",
    }),
  },
  chessClock: {
    limits: authoredLimits(TABLETOP_SOCIAL_PROPS_UNITS, {
      width: "The clock sets two players' times side by side.",
      height: "The clock's front holds the displays.",
      depth: "The clock stands on its base.",
      caseCorner: "The case has cut corners.",
      displayRise: "Each display stands out of the front.",
      displayWidth: "Each display shows a time across it.",
      displayHeight: "Each display shows digits.",
      buttonDiameter: "A finger strikes the button.",
      buttonRise: "The released button stands above the case.",
      buttonTravel: "The struck button sinks.",
      mass: "The clock weighs something.",
    }),
  },
};
