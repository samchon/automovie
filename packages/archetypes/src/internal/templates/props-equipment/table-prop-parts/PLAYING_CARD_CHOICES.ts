import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypePlayingCard } from "../../../../templates/props/AutoMovieArchetypePlayingCard";

export const PLAYING_CARD_CHOICES = {
  suit: kindsOf<AutoMovieArchetypePlayingCard.Suit>({
    hearts: true,
    diamonds: true,
    clubs: true,
    spades: true,
  }),
} as const;
