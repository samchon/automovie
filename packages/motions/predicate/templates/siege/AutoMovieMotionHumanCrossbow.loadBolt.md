# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes placing the held bolt onto the crossbow nock and releasing it through the handling template's put-down; the compiler solves the bolt placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs authored bolt, hand and crossbow fields into a literal socket putDown request naming nock point and via, without computing bolt geometry.
