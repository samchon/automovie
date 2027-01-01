import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeRemote } from "../../../../templates/props/AutoMovieArchetypeRemote";
import { REMOTE_MODELS } from "../handheld-electronics/REMOTE_MODELS";

export const REMOTE_CHOICES = { model: kindsOf<AutoMovieArchetypeRemote.Model>(REMOTE_MODELS) } as const;
