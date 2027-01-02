# Prepared readers

Require the same pose, rates and events at an instant regardless of seek order. Specify the covered interval, the result outside it and the response to infinite bounds. Identify which snapshot the reader retains after an edit or failed preparation.

Add a member to save work only when a consumer uses it. State how its result matches the ordinary read.

If a reader cannot [prove a property over an interval](../findings/verdicts.md), supply the required reads and their timing through its certification member. State which instants and cut sides those reads cover.

Never present the schedule itself as proof.
